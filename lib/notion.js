/**
 * Notion 公开页取数层（免 integration token）。
 * 通过 notion-client 的匿名模式读取已公开到网络的页面，
 * 进程内缓存 recordMap，构建一次站点只发必要请求。
 */
import { NotionAPI } from "notion-client";
import { getTextContent } from "notion-utils";

// 不传 authToken => 匿名读取公开页
const api = new NotionAPI();

const cache =
  globalThis.__nanotionPageCache || (globalThis.__nanotionPageCache = new Map());

/** 构建期发现的站内页面 id -> { slug, title }，供渲染器生成站内链接 */
export const discovered =
  globalThis.__nanotionDiscovered || (globalThis.__nanotionDiscovered = new Map());

export async function getPageRecordMap(pageId) {
  if (!pageId) return null;
  if (cache.has(pageId)) return cache.get(pageId);
  try {
    const recordMap = await api.getPage(pageId);
    cache.set(pageId, recordMap);
    return recordMap;
  } catch (err) {
    console.warn(`[nanotion] 抓取 Notion 页失败 ${pageId}: ${err.message}`);
    return null;
  }
}

/** 从 recordMap 中提取某个页面的直接子页面（child_page / 嵌套 page 块） */
export function rootChildrenPages(recordMap, pageId) {
  const page = recordMap?.block?.[pageId]?.value;
  if (!page) return [];
  const out = [];
  for (const cid of page.children || []) {
    const b = recordMap.block[cid]?.value;
    if (!b || b.type !== "child_page") continue;
    out.push({
      id: cid,
      title: getTextContent(b.properties?.title || []) || "未命名",
      icon: b.format?.page_icon || null,
    });
  }
  return out;
}

/**
 * 抓取根页面并发现其一级子页面。
 * 首页渲染与 getStaticPaths 共用；进程内缓存保证只请求一次。
 */
export async function discoverSite(rootPageId, maxPages = 200) {
  const recordMap = await getPageRecordMap(rootPageId);
  if (!recordMap) return null;
  const page = recordMap.block[rootPageId]?.value;
  const children = rootChildrenPages(recordMap, rootPageId).slice(0, maxPages);
  for (const c of children) {
    if (!discovered.has(c.id)) discovered.set(c.id, { slug: c.id, title: c.title });
  }
  return {
    recordMap,
    title: getTextContent(page?.properties?.title || []),
    icon: page?.format?.page_icon || null,
    children,
  };
}
