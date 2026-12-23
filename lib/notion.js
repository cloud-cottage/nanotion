/**
 * Notion 公开页取数层（免 integration token）。
 *
 * 兼容两类工作区（2026 Notion 接口迁移后）：
 *  - 老工作区：数据走 www.notion.so/api/v3（notion-client 老协议）。
 *  - 新版工作区（app.notion.com 链接、43d3… 式页面 ID）：www.notion.so 对匿名
 *    请求返回 403，数据只能从该站点的公开域名（xxx.notion.site）获取，
 *    且 pageId 需用带横线的 UUID 形态。
 * 因此按 [链接里解析出的域名 > 默认 www.notion.so] 的顺序探测，
 * 命中的域名缓存起来供子页面复用。
 *
 * 站点结构（2026 架构调整后）：
 *  - 站点标题取根页标题；站点子页面由根页的一级子页面定义，
 *    标题形如 `uri:标题`（兼容全角冒号），见 parseChildTitle / parseChildPages。
 *  - 只取排序前 MAX_CHILD_PAGES(20) 个；第一个即默认首页。
 */
import { getTextContent } from "notion-utils";

const cache =
  globalThis.__nanotionPageCache || (globalThis.__nanotionPageCache = new Map());

/** 成功后记住的接口 origin，如 "https://panpia.notion.site"；null = www.notion.so */
const hostMemo = globalThis.__nanotionHostMemo || (globalThis.__nanotionHostMemo = { current: undefined });

/** 构建期发现的站内页面 id -> { slug, title }，供渲染器生成站内链接 */
export const discovered =
  globalThis.__nanotionDiscovered || (globalThis.__nanotionDiscovered = new Map());

const UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export function undashed(id) {
  return String(id).replace(/-/g, "").toLowerCase();
}

export function dashed(id) {
  const h = undashed(id);
  return /^[0-9a-f]{32}$/.test(h)
    ? `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
    : h;
}

async function apiPost(origin, path, body) {
  const r = await fetch(`${origin}/api/v3/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "user-agent": UA,
      ...(origin !== "https://www.notion.so" ? { referer: `${origin}/` } : {}),
    },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${path} @${origin}`);
  return r.json();
}

/** 把接口返回的 block 表规范化：键与 children 统一为 32 位无横线 id，值保持旧版 { value } 包装 */
function normalizeBlocks(src) {
  const out = {};
  for (const [rawId, entry] of Object.entries(src || {})) {
    const v = entry?.value?.value ?? entry?.value ?? entry;
    if (!v || typeof v !== "object" || !v.type || !v.id) continue;
    const id = undashed(v.id);
    out[id] = {
      value: {
        ...v,
        id,
        children: (v.children || v.content || []).map(undashed),
      },
    };
  }
  return out;
}

/** 收集被 children 引用但尚未加载的 block id */
function missingIds(blockMap) {
  const missing = new Set();
  for (const entry of Object.values(blockMap)) {
    const v = entry?.value;
    if (!v || v.type === "child_page") continue;
    for (const cid of v.children || []) {
      if (!blockMap[cid]) missing.add(cid);
    }
  }
  return [...missing];
}

/** 候选接口 origin 列表：已记住的 > 配置链接解析出的 > 默认 www.notion.so */
function candidateOrigins(spaceHost) {
  const list = [];
  if (hostMemo.current) list.push(hostMemo.current);
  if (spaceHost && !list.includes(spaceHost)) list.push(spaceHost);
  if (!list.includes("https://www.notion.so")) list.push("https://www.notion.so");
  return list;
}

async function fetchFull(pageId, spaceHost) {
  const id = undashed(pageId);
  let lastErr = null;

  for (const origin of candidateOrigins(spaceHost)) {
    try {
      // 1) 分块翻完整个页面的引用树（新版接口一次只回一层，limit 放大减少往返）
      const blockMap = {};
      let cursor = { stack: [] };
      let chunkNumber = 0;
      for (let guard = 0; guard < 30; guard++) {
        const j = await apiPost(origin, "loadPageChunk", {
          pageId: dashed(id),
          limit: 200,
          cursor,
          chunkNumber,
          verticalColumns: false,
        });
        Object.assign(blockMap, normalizeBlocks(j?.recordMap?.block));
        cursor = j?.cursor || { stack: [] };
        if (!Array.isArray(cursor.stack) || cursor.stack.length === 0) break;
        chunkNumber += 1;
      }
      if (!blockMap[id]) throw new Error("页面不在返回数据中");

      // 2) 懒加载 children 引用到的缺失块（分栏/表格行/列表项等）
      for (let round = 0; round < 10; round++) {
        const ids = missingIds(blockMap);
        if (!ids.length) break;
        const j = await apiPost(origin, "syncRecordValues", {
          requests: ids.slice(0, 600).map((bid) => ({ table: "block", id: bid, version: -1 })),
        });
        Object.assign(blockMap, normalizeBlocks(j?.recordMap?.block));
      }

      hostMemo.current = origin;
      return { block: blockMap, origin };
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error("所有接口域名均失败");
}

export async function getPageRecordMap(pageId, spaceHost = null) {
  if (!pageId) return null;
  const key = undashed(pageId);
  if (cache.has(key)) return cache.get(key);
  try {
    const recordMap = await fetchFull(key, spaceHost);
    cache.set(key, recordMap);
    return recordMap;
  } catch (err) {
    console.warn(`[nanotion] 抓取 Notion 页失败 ${pageId}: ${err.message}`);
    return null;
  }
}

/** 标题 -> URL slug（与 lib/render.js 的锚点规则一致） */
export function slugifyTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fff-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/** 从 recordMap 中提取某个页面的直接子页面（旧 child_page / 新版嵌套 page 块） */
export function rootChildrenPages(recordMap, pageId) {
  const page = recordMap?.block?.[undashed(pageId)]?.value;
  if (!page) return [];
  const out = [];
  for (const cid of page.children || []) {
    const b = recordMap.block[cid]?.value;
    if (!b) continue;
    const isChild =
      b.type === "child_page" ||
      (b.type === "page" && cid !== page.id && undashed(b.parent_id || "") === undashed(pageId));
    if (!isChild) continue;
    out.push({
      id: cid,
      title: getTextContent(b.properties?.title || []) || "未命名",
      icon: b.format?.page_icon || null,
    });
  }
  return out;
}

/** discovered 里的 slug 是否已被别的页面占用 */
function slugTaken(slug) {
  for (const d of discovered.values()) {
    if (d.slug === slug) return true;
  }
  return false;
}

/** 站点子页面（根页一级子页面）数量上限 */
export const MAX_CHILD_PAGES = 20;

/** 不允许作为子页面路由 uri 的保留 slug（大小写不敏感，比较前已转小写） */
export const RESERVED_SLUGS = new Set([
  "terms",
  "privacy",
  "admin",
  "api",
  "_next",
  "favicon.ico",
  "favicon.svg",
  "robots.txt",
  "sitemap.xml",
]);

/**
 * 解析子页面标题 "uri:标题"（兼容全角冒号 "："）。
 * 冒号前为路由 uri（小写、无空格、非保留字），冒号后为页面标题/导航标题。
 * @param {string} title 子页面原始标题
 * @returns {{ uri: string, label: string } | null} 不符合格式返回 null
 */
export function parseChildTitle(title) {
  const m = /^([^:：]+)[:：]([\s\S]*)$/.exec(String(title ?? ""));
  if (!m) return null;
  const uri = m[1].trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(uri)) return null;
  if (RESERVED_SLUGS.has(uri)) return null;
  const label = m[2].trim();
  return { uri, label: label || uri };
}

/**
 * 批量解析一级子页面：只取前 MAX_CHILD_PAGES 个，
 * 标题不合格式的跳过，uri 重复的只保留先出现的，输出保持原顺序。
 * @param {Array<{ id: string, title: string, icon?: string|null }>} children
 *   rootChildrenPages 风格的子页面数组
 * @returns {Array<{ id: string, uri: string, label: string, icon: string|null }>}
 */
export function parseChildPages(children) {
  const out = [];
  const seen = new Set();
  const list = Array.isArray(children) ? children.slice(0, MAX_CHILD_PAGES) : [];
  for (const c of list) {
    const p = parseChildTitle(c?.title);
    if (!p || seen.has(p.uri)) continue;
    seen.add(p.uri);
    out.push({ id: c.id, uri: p.uri, label: p.label, icon: c.icon ?? null });
  }
  return out;
}

/**
 * 把一批子页面登记为站内路由。
 * 新形 { id, uri, label, icon }：uri 作 slug、label 作 title；
 * 旧形 { id, title, icon }：照旧 slugifyTitle(title) 作 slug。
 * 撞名回退页面 ID。
 */
export function registerPages(children) {
  for (const c of children) {
    if (discovered.has(c.id)) continue;
    const isNew = typeof c.uri === "string" && c.uri;
    const slug = isNew ? c.uri : slugifyTitle(c.title);
    const title = isNew ? c.label : c.title;
    discovered.set(c.id, { slug: slug && !slugTaken(slug) ? slug : c.id, title });
  }
}

/** 登记某页面的一级子页面（按 uri:标题 规则解析），供渲染站内链接与按需路由使用 */
export function registerChildren(recordMap, pageId) {
  registerPages(parseChildPages(rootChildrenPages(recordMap, pageId)));
}

/**
 * 按需路由兜底：按标题 slug 在页面树里逐层查找（BFS）。
 * 冷启动实例里 discovered 为空时，让深层页面的 /标题 短地址也能解析。
 * fetches 预算防止失控抓取；命中后沿途页面都已登记，链接也随之修正。
 */
export async function findPageBySlug(rootPageId, slug, opts = {}) {
  const { maxFetch = 100, spaceHost = null } = opts;
  const want = String(slug || "");
  if (!want) return null;
  for (const [pid, d] of discovered) {
    if (d.slug === want) return pid;
  }
  const seen = new Set([undashed(rootPageId)]);
  const queue = [...seen];
  let fetches = 0;
  while (queue.length && fetches < maxFetch) {
    const pid = queue.shift();
    const recordMap = await getPageRecordMap(pid, spaceHost);
    if (!recordMap) continue;
    fetches += 1;
    const kids = rootChildrenPages(recordMap, pid);
    registerPages(parseChildPages(kids));
    for (const [id2, d] of discovered) {
      if (d.slug === want) return id2;
    }
    for (const c of kids) {
      if (!seen.has(c.id)) {
        seen.add(c.id);
        queue.push(c.id);
      }
    }
  }
  return null;
}

/**
 * 抓取根页面并发现其一级子页面。
 * 首页渲染与 getStaticPaths 共用；进程内缓存保证只请求一次。
 */
export async function discoverSite(rootPageId, maxPages = 200, spaceHost = null) {
  // maxPages 保留仅为兼容旧调用签名；子页面数量上限统一由 parseChildPages 的
  // MAX_CHILD_PAGES(20) 控制。
  const recordMap = await getPageRecordMap(rootPageId, spaceHost);
  if (!recordMap) return null;
  const id = undashed(rootPageId);
  const page = recordMap.block[id]?.value;
  // 一级子页面：先取全量（rawChildren），再按 uri:标题 规则解析（限 20 个）并登记
  const rawChildren = rootChildrenPages(recordMap, id);
  const children = parseChildPages(rawChildren);
  registerPages(children);
  return {
    recordMap,
    title: getTextContent(page?.properties?.title || []),
    icon: page?.format?.page_icon || null,
    children,
    rawChildren,
  };
}
