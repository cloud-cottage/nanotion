/**
 * 后台设置页的字段 schema 与校验（仅服务端使用）。
 *
 * SETTINGS 是 14 个可编辑字段的唯一事实来源：表单渲染、环境变量回填、
 * 保存前校验都以它为准。字段本身仍然存放在环境变量里（见 lib/config.js）。
 */

import { config, iconSvgToDataUri } from "./config";

/** 全部可编辑字段，顺序即后台表单展示顺序 */
export const SETTINGS = [
  {
    key: "language",
    env: "NANOTION_LANGUAGE",
    label: "Language / 语言",
    type: "select",
    group: "appearance",
    options: [
      { value: "zh", label: "中文" },
      { value: "en", label: "English" },
      { value: "fr", label: "Français" },
      { value: "de", label: "Deutsch" },
    ],
  },
  {
    key: "theme",
    env: "NANOTION_THEME",
    label: "Theme / 日间夜间模式",
    type: "select",
    group: "appearance",
    options: [
      { value: "light", label: "浅色 Light" },
      { value: "dark", label: "深色 Dark" },
      { value: "system", label: "跟随系统 System" },
    ],
  },
  {
    key: "colorScheme",
    env: "NANOTION_COLOR_SCHEME",
    label: "Color Scheme / 色系主题",
    type: "select",
    group: "appearance",
    options: [
      { value: "blue", label: "蓝色系 Blue" },
      { value: "green", label: "绿色系 Green" },
      { value: "purple", label: "紫色系 Purple" },
      { value: "orange", label: "橙色系 Orange" },
    ],
  },
  { key: "title", env: "NANOTION_TITLE", label: "站点标题", type: "text", group: "basic" },
  { key: "description", env: "NANOTION_DESCRIPTION", label: "站点描述", type: "textarea", group: "basic" },
  { key: "notionPageId", env: "NOTION_PAGE_ID", label: "Notion 页面链接或 ID", type: "text", group: "basic" },
  { key: "faviconSvg", env: "NANOTION_FAVICON_SVG", label: "Favicon SVG 源码（浏览器标签页图标）", type: "textarea", group: "basic" },
  { key: "logoSvg", env: "NANOTION_LOGO_SVG", label: "Logo SVG 源码（页头品牌图标）", type: "textarea", group: "basic" },
  {
    key: "nav",
    env: "NANOTION_NAV",
    label: "顶部导航 JSON 数组（每项含 label 与 href）",
    type: "json",
    group: "nav",
  },
  {
    key: "footer",
    env: "NANOTION_FOOTER",
    label: "页脚 JSON 对象（含 text 与 links）",
    type: "json",
    group: "nav",
  },
  { key: "headerHtml", env: "NANOTION_HEADER_HTML", label: "自定义页头 HTML", type: "textarea", group: "nav" },
  { key: "footerHtml", env: "NANOTION_FOOTER_HTML", label: "自定义页脚 HTML", type: "textarea", group: "nav" },
  { key: "terms", env: "NANOTION_TERMS", label: "用户协议正文 Markdown", type: "textarea", group: "legal" },
  { key: "privacy", env: "NANOTION_PRIVACY", label: "隐私条款正文 Markdown", type: "textarea", group: "legal" },
];

/** 单个字段的长度上限（字符数） */
const MAX_LENGTH = {
  title: 500,
  description: 5000,
  notionPageId: 5000,
  headerHtml: 200000,
  footerHtml: 200000,
  terms: 200000,
  privacy: 200000,
};

/** 保存前需要去掉首尾空白的字段 */
const TRIM_KEYS = new Set(["title", "description", "notionPageId"]);

/**
 * 校验单个字段值。
 * @param {string} key 字段名（SETTINGS 里的 key）
 * @param {string} value 表单提交的原始字符串
 * @returns {{ ok: boolean, value: string, error: string|null, code: string|null }}
 *   ok 为 true 时 value 是规范化后的保存值、error 与 code 均为 null；
 *   ok 为 false 时 error 是人类可读的中文原因、code 是机器可读的错误码
 *   （unknown_field / not_string / invalid_language / invalid_theme /
 *   invalid_color_scheme / invalid_nav / invalid_footer /
 *   invalid_favicon_svg / invalid_logo_svg / too_long）。
 */
export function validateField(key, value) {
  const def = SETTINGS.find((s) => s.key === key);
  if (!def) return { ok: false, value: typeof value === "string" ? value : "", error: "未知字段", code: "unknown_field" };
  if (typeof value !== "string") return { ok: false, value: "", error: "字段值必须是字符串", code: "not_string" };

  if (key === "language") {
    if (value === "zh" || value === "en" || value === "fr" || value === "de") return { ok: true, value, error: null, code: null };
    return { ok: false, value, error: "Language 只能是 zh、en、fr 或 de", code: "invalid_language" };
  }

  if (key === "theme") {
    if (value === "light" || value === "dark" || value === "system") return { ok: true, value, error: null, code: null };
    return { ok: false, value, error: "Theme 只能是 light、dark 或 system", code: "invalid_theme" };
  }

  if (key === "colorScheme") {
    if (value === "blue" || value === "green" || value === "purple" || value === "orange") return { ok: true, value, error: null, code: null };
    return { ok: false, value, error: "Color Scheme 只能是 blue、green、purple 或 orange", code: "invalid_color_scheme" };
  }

  if (key === "nav") {
    // 空串（含纯空白）视为清空导航
    if (!value.trim()) return { ok: true, value: "", error: null, code: null };
    let arr = null;
    try {
      arr = JSON.parse(value);
    } catch (err) {
      arr = null;
    }
    const valid =
      Array.isArray(arr) &&
      arr.every(
        (item) =>
          item &&
          typeof item === "object" &&
          typeof item.label === "string" &&
          item.label.length > 0 &&
          typeof item.href === "string" &&
          item.href.length > 0
      );
    // 通过时保留用户输入原文
    if (valid) return { ok: true, value, error: null, code: null };
    return { ok: false, value, error: "导航必须是含 label 与 href 的 JSON 数组", code: "invalid_nav" };
  }

  if (key === "footer") {
    if (value === "") return { ok: true, value: "", error: null, code: null };
    let obj = null;
    try {
      obj = JSON.parse(value);
    } catch (err) {
      obj = null;
    }
    // 必须是普通对象：数组与 null 都不算
    if (obj && typeof obj === "object" && !Array.isArray(obj)) return { ok: true, value, error: null, code: null };
    return { ok: false, value, error: "页脚必须是 JSON 对象", code: "invalid_footer" };
  }

  if (key === "faviconSvg") {
    if (value === "") return { ok: true, value: "", error: null, code: null };
    const trimmed = value.trim();
    // 通过时保存 trim 后的原文
    if (iconSvgToDataUri(trimmed)) return { ok: true, value: trimmed, error: null, code: null };
    return { ok: false, value, error: "Favicon SVG 不合法或包含不安全内容", code: "invalid_favicon_svg" };
  }

  if (key === "logoSvg") {
    if (value === "") return { ok: true, value: "", error: null, code: null };
    const trimmed = value.trim();
    // 通过时保存 trim 后的原文
    if (iconSvgToDataUri(trimmed)) return { ok: true, value: trimmed, error: null, code: null };
    return { ok: false, value, error: "Logo SVG 不合法或包含不安全内容", code: "invalid_logo_svg" };
  }

  const max = MAX_LENGTH[key];
  if (max !== undefined && value.length > max) return { ok: false, value, error: "内容过长", code: "too_long" };

  return { ok: true, value: TRIM_KEYS.has(key) ? value.trim() : value, error: null, code: null };
}

/**
 * 读取 14 个字段的当前值，全部转成字符串，供后台表单回填。
 * 优先用本次从环境变量读到的原始值（config.rawEnv），缺省时回落到
 * config 里已解析、已规范化的值。
 */
export function currentSettings() {
  const fallback = {
    language: config.language,
    theme: config.theme,
    colorScheme: config.colorScheme,
    title: config.title,
    description: config.description,
    notionPageId: config.rootPageId || "",
    nav: JSON.stringify(config.nav, null, 2),
    footer: JSON.stringify(config.footer, null, 2),
    faviconSvg: config.faviconSvgRaw,
    logoSvg: config.logoSvgRaw,
  };

  // 规范化字段不取 rawEnv 原始串：原始环境变量可能是非法值（如 language=xx、theme=neon），
  // 一律回落到 config 里已校验过的值
  const NORMALIZED_KEYS = new Set(["language", "theme", "colorScheme"]);

  const out = {};
  for (const { key } of SETTINGS) {
    const raw = NORMALIZED_KEYS.has(key) ? undefined : config.rawEnv[key];
    if (typeof raw === "string") {
      out[key] = raw;
    } else if (Array.isArray(raw) || (raw && typeof raw === "object")) {
      // JSON 类字段在 rawEnv 里可能已是解析后的数组/对象，回填时重新序列化
      out[key] = JSON.stringify(raw, null, 2);
    } else {
      out[key] = Object.prototype.hasOwnProperty.call(fallback, key) ? fallback[key] : "";
    }
  }
  return out;
}
