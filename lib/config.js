/**
 * 站点配置加载（仅服务端使用）。
 *
 * 唯一来源是环境变量（Vercel：Settings → Environment Variables）。
 * 站点定制化数据一律不进 git、不存本地文件：
 *   1. NANOTION_CONFIG / SITE_CONFIG —— 整份 JSON 塞进一条变量
 *   2. 单字段变量（NOTION_PAGE_ID、NANOTION_TITLE …）—— 按字段覆盖整包
 *   3. 完全未配置时不做任何回落，页面直接展示设置引导页
 *
 * site.example/config.json 只是字段说明文档，不会被读取。
 */

/** 整份配置塞进一个变量时用的键名 */
const BLOB_KEYS = ["NANOTION_CONFIG", "SITE_CONFIG"];
/** 数组/对象类字段，单条环境变量里需要 JSON 解析 */
const JSON_FIELDS = new Set(["posts", "pages", "nav", "footer"]);

/** 单字段环境变量 -> 配置字段 */
const FIELD_VARS = {
  notionPageId: ["NOTION_PAGE_ID", "NANOTION_PAGE_ID", "NANOTION_NOTION_PAGE_ID"],
  title: ["NANOTION_TITLE", "SITE_TITLE"],
  description: ["NANOTION_DESCRIPTION", "SITE_DESCRIPTION"],
  favicon: ["NANOTION_FAVICON", "SITE_FAVICON"],
  avatar: ["NANOTION_AVATAR", "SITE_AVATAR"],
  revalidate: ["NANOTION_REVALIDATE", "SITE_REVALIDATE"],
  maxCrawlPages: ["NANOTION_MAX_CRAWL_PAGES"],
  headerHtml: ["NANOTION_HEADER_HTML", "SITE_HEADER_HTML"],
  footerHtml: ["NANOTION_FOOTER_HTML", "SITE_FOOTER_HTML"],
  posts: ["NANOTION_POSTS"],
  pages: ["NANOTION_PAGES"],
  nav: ["NANOTION_NAV"],
  footer: ["NANOTION_FOOTER"],
};

function envText(name) {
  const v = process.env[name];
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s ? s : null;
}

/**
 * 从任意写法中解析出 32 位 Notion 页面 ID。
 * 支持：裸 ID（带/不带横线）、notion.site / notion.so 完整链接。
 * 链接形如 /Some-Title-<32hex>，标题 slug 可能以十六进制字符结尾（如 "...Site-6b7b..."），
 * 因此必须锚定字符串结尾取最后 32 位，而不是取第一个匹配。
 */
export function parsePageId(input) {
  if (!input) return null;
  const s = String(input).trim();
  const clean = s.split(/[?#]/)[0];
  const last = clean.split("/").filter(Boolean).pop() || clean;
  const hexish = last.replace(/-/g, "");
  const tail = hexish.match(/([0-9a-fA-F]{32})$/);
  if (tail) return tail[1].toLowerCase();
  const all = hexish.match(/([0-9a-fA-F]{32})/g);
  if (all && all.length > 0) return all[all.length - 1].toLowerCase();
  return null;
}

/** 读取环境变量里的配置，返回 null 表示完全没配 */
function readEnvConfig() {
  const out = {};
  let found = false;

  for (const key of BLOB_KEYS) {
    const blob = envText(key);
    if (!blob) continue;
    try {
      const obj = JSON.parse(blob);
      if (obj && typeof obj === "object" && !Array.isArray(obj)) {
        Object.assign(out, obj);
        found = true;
      } else {
        console.warn(`[nanotion] ${key} 不是 JSON 对象，已忽略`);
      }
    } catch (err) {
      console.warn(`[nanotion] ${key} 解析失败，已忽略: ${err.message}`);
    }
  }

  for (const [field, names] of Object.entries(FIELD_VARS)) {
    for (const name of names) {
      const val = envText(name);
      if (val === null) continue;
      found = true;
      if (JSON_FIELDS.has(field)) {
        try {
          const parsed = JSON.parse(val);
          const ok = Array.isArray(parsed) || (parsed && typeof parsed === "object");
          if (ok) out[field] = parsed;
          else console.warn(`[nanotion] ${name} 结构不符合预期，已忽略`);
        } catch (err) {
          console.warn(`[nanotion] ${name} 解析失败，已忽略: ${err.message}`);
        }
      } else {
        out[field] = val;
      }
      break; // 同一字段只取第一个命中的变量名
    }
  }

  return found ? out : null;
}

function load() {
  const envRaw = readEnvConfig();
  const usingExample = !envRaw; // 完全没配环境变量 → 页面展示设置引导
  const raw = envRaw || {};

  const rootPageId = parsePageId(raw.notionPageId || raw.rootPageId) || null;

  // 从链接里提取公开站点域名提示：
  //  - xxx.notion.site 直接可用
  //  - app.notion.com/p/<workspace>/… 的 workspace 段大概率就是 <workspace>.notion.site
  let spaceHost = null;
  const rawLink = String(raw.notionPageId || raw.rootPageId || "");
  const hostMatch = rawLink.match(/https?:\/\/([a-z0-9-]+)\.notion\.site/i);
  if (hostMatch) {
    spaceHost = `https://${hostMatch[1].toLowerCase()}.notion.site`;
  } else {
    const appMatch = rawLink.match(/https?:\/\/app\.notion\.com\/p\/([^/?#]+)/i);
    if (appMatch && /^[a-z0-9-]+$/i.test(appMatch[1])) {
      spaceHost = `https://${appMatch[1].toLowerCase()}.notion.site`;
    }
  }

  const posts = (raw.posts || [])
    .map((p) => ({ ...p, pageId: parsePageId(p.pageId), draft: !!p.draft }))
    .filter((p) => p.pageId && p.slug);

  const pages = (raw.pages || [])
    .map((p) => ({ ...p, pageId: parsePageId(p.pageId) }))
    .filter((p) => p.pageId && p.slug);

  return {
    source: usingExample ? "none" : "env",
    usingExample,
    rootPageId,
    spaceHost,
    title: raw.title || "Nanotion",
    description: raw.description || "",
    favicon: raw.favicon || "/favicon.svg",
    avatar: raw.avatar || "",
    revalidate: Number.isFinite(+raw.revalidate) ? Math.max(0, +raw.revalidate) : 300,
    maxCrawlPages: Number.isFinite(+raw.maxCrawlPages) ? +raw.maxCrawlPages : 200,
    headerHtml: typeof raw.headerHtml === "string" ? raw.headerHtml.trim() : "",
    footerHtml: typeof raw.footerHtml === "string" ? raw.footerHtml.trim() : "",
    posts,
    pages,
    nav: Array.isArray(raw.nav) ? raw.nav : [],
    footer: raw.footer || {},
  };
}

export const config = load();

/** 仅含展示字段的安全对象，可下发给客户端组件 */
export function siteView() {
  const nav =
    config.nav && config.nav.length
      ? config.nav
      : config.pages.map((p) => ({ label: p.title || p.slug, href: `/${p.slug}` }));
  return {
    title: config.title,
    description: config.description,
    favicon: config.favicon,
    avatar: config.avatar,
    nav,
    footer: config.footer || {},
    headerHtml: config.headerHtml,
    footerHtml: config.footerHtml,
  };
}

/** 已知 pageId -> 站内路由（posts 优先于 pages） */
export function internalHref(pageId) {
  const post = config.posts.find((p) => p.pageId === pageId);
  if (post) return `/${post.slug}`;
  const page = config.pages.find((p) => p.pageId === pageId);
  if (page) return `/${page.slug}`;
  return null;
}
