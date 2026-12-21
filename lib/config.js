/**
 * 站点配置加载（仅服务端使用）。
 * 优先级：site/config.json（用户 fork 后自持） > site.example/config.json（上游模板）
 * 上游仓库永远不会出现 site/ 路径，因此 git pull 更新不会与用户配置冲突。
 *
 * 注意：本模块会读取本地文件，绝不能被客户端组件顶层 import。
 * 展示所需的纯数据请通过 siteView() 取，并在 getStaticProps 里下发给前端。
 */
import fs from "node:fs";
import path from "node:path";

const USER_PATH = "site/config.json";
const EXAMPLE_PATH = "site.example/config.json";

function readJson(abs) {
  try {
    return JSON.parse(fs.readFileSync(abs, "utf8"));
  } catch (err) {
    console.warn(`[nanotion] 配置文件解析失败: ${abs} - ${err.message}`);
    return null;
  }
}

/**
 * 从任意写法中解析出 32 位 Notion 页面 ID。
 * 支持：裸 ID（带/不带横线）、notion.site / notion.so 完整链接。
 */
export function parsePageId(input) {
  if (!input) return null;
  const s = String(input).trim();
  const clean = s.split(/[?#]/)[0];
  const last = clean.split("/").filter(Boolean).pop() || clean;
  const hexish = last.replace(/-/g, "");
  const matches = hexish.match(/([0-9a-fA-F]{32})/g);
  if (matches && matches.length > 0) return matches[matches.length - 1].toLowerCase();
  return null;
}

function load() {
  const cwd = process.cwd();
  const userAbs = path.join(cwd, USER_PATH);
  const exampleAbs = path.join(cwd, EXAMPLE_PATH);

  let raw = null;
  let usingExample = false;
  if (fs.existsSync(userAbs)) {
    raw = readJson(userAbs);
  } else if (fs.existsSync(exampleAbs)) {
    raw = readJson(exampleAbs);
    usingExample = true;
  }
  raw = raw || {};

  const rootPageId = parsePageId(raw.notionPageId || raw.rootPageId) || null;

  const posts = (raw.posts || [])
    .map((p) => ({ ...p, pageId: parsePageId(p.pageId), draft: !!p.draft }))
    .filter((p) => p.pageId && p.slug);

  const pages = (raw.pages || [])
    .map((p) => ({ ...p, pageId: parsePageId(p.pageId) }))
    .filter((p) => p.pageId && p.slug);

  return {
    usingExample,
    rootPageId,
    title: raw.title || "Nanotion",
    description: raw.description || "",
    favicon: raw.favicon || "/favicon.svg",
    avatar: raw.avatar || "",
    revalidate: Number.isFinite(+raw.revalidate) ? Math.max(0, +raw.revalidate) : 300,
    maxCrawlPages: Number.isFinite(+raw.maxCrawlPages) ? +raw.maxCrawlPages : 200,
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
