/**
 * 站点配置加载（仅服务端使用）。
 *
 * 站点定制化数据一律来自环境变量（Vercel：Settings → Environment Variables）：
 *   1. NANOTION_CONFIG / SITE_CONFIG —— 整份 JSON 塞进一条变量
 *   2. 单字段变量（NOTION_PAGE_ID、NANOTION_TITLE、NANOTION_ICON_SVG …）
 *   3. 完全未配置时不做任何回落，页面直接展示设置引导页
 *
 * 例外是「产品默认值」：站点图标 SVG 与条款/隐私文本在未配置时使用仓库内置
 * 默认值（public/favicon.svg、lib/legal-defaults.js）——它们是代码而非用户数据。
 *
 * site.example/config.json 只是字段说明文档，不会被读取。
 */

/** 整份配置塞进一个变量时用的键名 */
const BLOB_KEYS = ["NANOTION_CONFIG", "SITE_CONFIG"];
/** 数组/对象类字段，单条环境变量里需要 JSON 解析 */
const JSON_FIELDS = new Set(["posts", "pages", "nav", "footer"]);

/**
 * 校验用户粘贴的 icon SVG，安全后转为可直接用作 href 的 data URI。
 * 只做黑名单式清理：去掉 script/foreignObject/on* 事件与 href/xlink:href、
 * 外部引用（@import/url(http)），并强制根元素声明 xmlns 与 viewBox。
 * 任何无法确认安全的输入一律返回 null（回落到默认图标）。
 */
export function iconSvgToDataUri(input) {
  let s = typeof input === "string" ? input.trim() : "";
  if (!s || s.length > 200_000) return null;

  // 必须是单一 <svg> 根
  const svgOpen = s.match(/^<svg\b[^>]*>/i);
  if (!svgOpen || !/<\/svg>\s*$/i.test(s)) return null;

  // 剥离注释与 XML 声明/DOCTYPE，避免注释里藏 payload
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(/<\?[\s\S]*?\?>/g, "").replace(/<!DOCTYPE[^>]*>/i, "");

  // 危险构造直接拒绝
  if (/<\s*(script|foreignObject|iframe|object|embed|animate|set)\b/i.test(s)) return null;
  if (/\son[a-z]+\s*=/i.test(s)) return null;
  if (/\s(href|xlink:href|formaction)\s*=/i.test(s)) return null;
  if (/url\s*\(\s*['"]?\s*(https?:|\/\/)/i.test(s)) return null;
  if (/@import/i.test(s)) return null;
  // <style> 只允许出现在 svg 内且不包含上述危险内容，此处保守起见直接拒绝外链样式表以外的属性风险
  if (/<\s*style\b/i.test(s) && /expression|javascript:|behavior\s*:/i.test(s)) return null;

  // 属性值里也不许出现伪协议
  if (/javascript\s*:/i.test(s)) return null;

  // 根元素补齐 xmlns / viewBox，保证浏览器按图片渲染
  let head = svgOpen[0];
  if (!/\sxmlns\s*=/i.test(head)) head = head.replace(/^<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  head = head.replace(/^<svg([^>]*)>/i, (m, attrs) => {
    if (!/\sversion\s*=/i.test(attrs)) attrs += ' version="1.1"';
    return `<svg${attrs}>`;
  });
  // 用原始开标签长度切出主体：head 补齐 xmlns/version 后变长，不能拿新长度去 slice 原串
  s = head + s.slice(svgOpen[0].length);

  if (!/^<svg\b[^>]*>/i.test(s)) return null;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(s)}`;
}

/** 单字段环境变量 -> 配置字段 */
const FIELD_VARS = {
  notionPageId: ["NOTION_PAGE_ID", "NANOTION_PAGE_ID", "NANOTION_NOTION_PAGE_ID"],
  title: ["NANOTION_TITLE", "SITE_TITLE"],
  description: ["NANOTION_DESCRIPTION", "SITE_DESCRIPTION"],
  favicon: ["NANOTION_FAVICON", "SITE_FAVICON"],
  iconSvg: ["NANOTION_ICON_SVG", "SITE_ICON_SVG"],
  faviconSvg: ["NANOTION_FAVICON_SVG", "SITE_FAVICON_SVG"],
  logoSvg: ["NANOTION_LOGO_SVG", "SITE_LOGO_SVG"],
  language: ["NANOTION_LANGUAGE", "SITE_LANGUAGE"],
  theme: ["NANOTION_THEME", "SITE_THEME"],
  colorScheme: ["NANOTION_COLOR_SCHEME", "SITE_COLOR_SCHEME"],
  terms: ["NANOTION_TERMS", "SITE_TERMS"],
  privacy: ["NANOTION_PRIVACY", "SITE_PRIVACY"],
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

  // 图标：新字段优先（faviconSvg 页签图标 / logoSvg 页头品牌图标），旧 iconSvg 兼容两者，最后回落旧 URL 与内置默认
  const faviconSvgHref = iconSvgToDataUri(raw.faviconSvg);
  if (raw.faviconSvg && !faviconSvgHref) {
    console.warn("[nanotion] NANOTION_FAVICON_SVG 不是安全的 <svg> 片段，已回落到默认图标");
  }
  const logoSvgHref = iconSvgToDataUri(raw.logoSvg);
  if (raw.logoSvg && !logoSvgHref) {
    console.warn("[nanotion] NANOTION_LOGO_SVG 不是安全的 <svg> 片段，已回落到默认图标");
  }
  const legacyIconHref = iconSvgToDataUri(raw.iconSvg);
  if (raw.iconSvg && !legacyIconHref) {
    console.warn("[nanotion] NANOTION_ICON_SVG 不是安全的 <svg> 片段，已回落到默认图标");
  }
  const faviconHref = faviconSvgHref || legacyIconHref || raw.favicon || "/favicon.svg";
  const logoHref = logoSvgHref || legacyIconHref || raw.avatar || faviconHref;
  const iconHref = faviconHref;

  // 语言：只认 zh / en / fr / de，否则一律回落中文
  const language =
    raw.language === "zh" || raw.language === "en" || raw.language === "fr" || raw.language === "de" ? raw.language : "zh";
  // 主题：只认 light / dark / system，否则回落浅色
  const theme = raw.theme === "light" || raw.theme === "dark" || raw.theme === "system" ? raw.theme : "light";
  // 色系主题：只认 blue / green / purple / orange 四者，否则一律回落 blue
  const colorScheme =
    raw.colorScheme === "blue" || raw.colorScheme === "green" || raw.colorScheme === "purple" || raw.colorScheme === "orange"
      ? raw.colorScheme
      : "blue";

  return {
    source: usingExample ? "none" : "env",
    usingExample,
    rootPageId,
    spaceHost,
    title: raw.title || "nanotion",
    description: raw.description || "",
    favicon: raw.favicon || "/favicon.svg",
    faviconHref,
    logoHref,
    iconHref,
    terms: typeof raw.terms === "string" ? raw.terms.trim() : "",
    privacy: typeof raw.privacy === "string" ? raw.privacy.trim() : "",
    avatar: raw.avatar || "",
    revalidate: Number.isFinite(+raw.revalidate) ? Math.max(0, +raw.revalidate) : 300,
    maxCrawlPages: Number.isFinite(+raw.maxCrawlPages) ? +raw.maxCrawlPages : 200,
    headerHtml: typeof raw.headerHtml === "string" ? raw.headerHtml.trim() : "",
    footerHtml: typeof raw.footerHtml === "string" ? raw.footerHtml.trim() : "",
    posts,
    pages,
    nav: Array.isArray(raw.nav) ? raw.nav : [],
    footer: raw.footer || {},
    language,
    theme,
    colorScheme,
    // 仅供后台设置页使用（siteView 不下发）：图标 SVG 原始文本与本次读到的原始环境变量
    iconSvgRaw: typeof raw.iconSvg === "string" ? raw.iconSvg : "",
    faviconSvgRaw: typeof raw.faviconSvg === "string" ? raw.faviconSvg : "",
    logoSvgRaw: typeof raw.logoSvg === "string" ? raw.logoSvg : "",
    rawEnv: envRaw || {},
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
    faviconHref: config.faviconHref,
    logoHref: config.logoHref,
    iconHref: config.iconHref,
    avatar: config.avatar,
    nav,
    footer: config.footer || {},
    headerHtml: config.headerHtml,
    footerHtml: config.footerHtml,
    language: config.language,
    theme: config.theme,
    colorScheme: config.colorScheme,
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
