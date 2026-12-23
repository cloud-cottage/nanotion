/**
 * 站点运行期元数据解析（仅服务端使用，供页面 getStaticProps 调用）。
 *
 * 规则（无 legacy 退路）：
 *  1. 未配置（usingExample / 无 rootPageId）→ mode "unconfigured"，交回引导页逻辑。
 *  2. 根页面拉取失败 → mode "fetchfail"，导航清空，由调用方展示错误页。
 *  3. 根页面存在但没有合规一级子页面（标题须为 uri:标题）→ mode "nochildren"，
 *     导航清空，由调用方展示「缺少子页面」的报错页。不再回退旧 nav / 根页正文。
 *  4. 解析出一级子页面 → mode "children"：导航自动生成（label=标题、href=/<uri>），
 *     首页 = 第一个子页面。
 *
 * 图标：根页面的 Notion page icon（notionIconHref）自动作为 favicon/logo，
 * 用户显式配置的 logoSvg 优先级更高。
 *
 * 纯函数式组合，不修改全局 config；不抛异常，由调用方按 mode 决定渲染。
 */
import { config, siteView } from "./config";
import { discoverSite } from "./notion";

/**
 * 把 Notion 的 page_icon 转成可直接用于 <link rel="icon"> / <img src> 的 href。
 * - "/" 开头的相对路径 → 拼 https://www.notion.so（如 /icons/x.svg）
 * - http(s):// 开头 → 原样返回
 * - emoji / 短文本 → 包成 data:image/svg+xml 的内联 SVG
 * - 其余（非字符串、空白、过长、含 <>&"' 等危险字符）→ null
 * @param {unknown} icon Notion 根页 format.page_icon
 * @returns {string|null}
 */
export function notionIconHref(icon) {
  if (typeof icon !== "string") return null;
  const s = icon.trim();
  if (!s) return null;

  if (s.startsWith("/")) return "https://www.notion.so" + s;
  if (/^https?:\/\//i.test(s)) return s;

  // emoji / 短文本：按码点计长，且不许有空白或会破坏 data URI / HTML 的字符
  if (Array.from(s).length > 16) return null;
  if (/\s/.test(s)) return null;
  if (/[<>&"']/.test(s)) return null;

  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
    `<text x="50" y="50" font-size="80" text-anchor="middle" dominant-baseline="central">${s}</text>` +
    "</svg>";
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * @returns {Promise<{
 *   site: object,
 *   mode: "children"|"nochildren"|"fetchfail"|"unconfigured",
 *   children: Array<{id:string,uri:string,label:string,icon:string|null}>,
 *   home: object|null,
 *   root: object|null
 * }>}
 */
export async function resolveSite() {
  const base = siteView();

  // 组装 site：title / nav / 图标三件套永远显式给值
  const buildSite = (title, nav, notionIcon) => ({
    ...base,
    title,
    nav,
    faviconHref: notionIcon || base.faviconHref,
    // 没填自定义 logoSvg 时页头品牌图也用 Notion 根页图标；填了就尊重用户配置
    logoHref: config.logoSvgRaw ? base.logoHref : notionIcon || base.logoHref,
  });

  // 未配置：沿用旧站点视图，交回引导页逻辑
  if (config.usingExample || !config.rootPageId) {
    return {
      site: buildSite(base.title, base.nav, null),
      mode: "unconfigured",
      children: [],
      home: null,
      root: null,
    };
  }

  const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);

  // 根页拉取失败：报错页，导航清空（不再回退旧行为）
  if (!root) {
    return {
      site: buildSite(base.title || "nanotion", [], null),
      mode: "fetchfail",
      children: [],
      home: null,
      root: null,
    };
  }

  // 标题：根页标题 > 旧 config.title > "nanotion"
  const rootTitle = root.title ? String(root.title).trim() : "";
  const siteTitle = rootTitle || base.title || "nanotion";
  const notionIcon = notionIconHref(root.icon);

  const children = Array.isArray(root.children) ? root.children : [];

  // 没有合规一级子页面：报错页（不再回退根页正文 / 旧 nav）
  if (children.length === 0) {
    return {
      site: buildSite(siteTitle, [], notionIcon),
      mode: "nochildren",
      children: [],
      home: null,
      root,
    };
  }

  // children 模式：导航自动生成，首页取第一个子页面
  const nav = children.map((c) => ({ label: c.label, href: "/" + c.uri }));
  return {
    site: buildSite(siteTitle, nav, notionIcon),
    mode: "children",
    children,
    home: children[0],
    root,
  };
}
