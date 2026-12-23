/**
 * /admin 管理后台界面文案（zh / en / fr / de 四语言）。
 *
 * 页面语言跟随站点 NANOTION_LANGUAGE（见 lib/config.js 的 config.language）：
 * 未知语言一律回落 zh。四张表键集必须完全一致；为防漏键，
 * adminStrings() 会把所选语言表深度合并到 zh 基表之上，缺失键自动补 zh。
 *
 * 本文件零依赖、纯数据，可单独拷出（改名 .mjs）做键集校验。
 * 变量名、路由、环境变量名、邮箱示例等在任何语言里都逐字保留。
 */

const zh = {
  /** 页头 */
  pageTitle: "管理后台 · nanotion",
  brandTitle: "nanotion 管理后台",
  backToSite: "返回站点",
  logout: "退出登录",
  loggingOut: "退出中…",
  logoutFailed: "退出登录失败，请稍后重试",

  /** 未配置面板 */
  config: {
    title: "管理后台尚未配置",
    guide: "请先在 Vercel 项目设置中补齐以下环境变量，保存后重新部署：",
    env: {
      NANOTION_ADMIN_EMAIL: "后台登录邮箱",
      NANOTION_ADMIN_PASSWORD: "后台登录密码",
      VERCEL_TOKEN: "Vercel 访问令牌，用于写入环境变量并触发部署；不配则只能登录不能保存",
    },
    notes: [
      "邮箱必须是 QQ 邮箱或 Gmail 的完整形式（如 name@qq.com）。",
      "改完环境变量需要 Redeploy 才生效。",
      "项目 ID 由 Vercel 自动注入的 VERCEL_PROJECT_ID（或项目名）识别，一般无需填写；若项目未开启「自动暴露系统环境变量」或自定义了项目，可手动添加 NANOTION_VERCEL_PROJECT_ID；VERCEL_TEAM_ID 可选，个人项目可不填。",
    ],
  },

  /** 登录表单 */
  login: {
    title: "登录",
    email: "邮箱",
    password: "密码",
    submit: "登录",
    submitting: "登录中…",
    hint: "用户名可用 QQ 邮箱或 Gmail 完整地址，本页不提供忘记密码。",
    errors: {
      invalid_credentials: "邮箱或密码不正确",
      rate_limited: "尝试次数过多，请 {seconds} 秒后重试",
      admin_not_configured:
        "管理员尚未配置：请在 Vercel 环境变量里设置 NANOTION_ADMIN_EMAIL 与 NANOTION_ADMIN_PASSWORD 后重新部署",
      server_error: "服务器错误",
      network_error: "网络异常，请稍后重试",
      unknown: "登录失败，请稍后重试",
    },
  },

  /** Tab 标题：键 = schema 里分组的稳定 id */
  tabs: {
    appearance: "外观",
    basic: "基础",
    nav: "导航与页脚",
    legal: "法务",
  },

  /** 14 个字段的 label（键 = 字段 key，缺失时回落 schema 的 field.label） */
  fields: {
    language: "Language / 语言",
    theme: "Theme / 日间夜间模式",
    colorScheme: "Color Scheme / 色系主题",
    title: "站点标题",
    description: "站点描述",
    notionPageId: "Notion 页面链接或 ID",
    faviconSvg: "Favicon SVG 源码（浏览器标签页图标）",
    logoSvg: "Logo SVG 源码（页头品牌图标）",
    nav: "顶部导航 JSON 数组（每项含 label 与 href）",
    footer: "页脚 JSON 对象（含 text 与 links）",
    headerHtml: "自定义页头 HTML",
    footerHtml: "自定义页脚 HTML",
    terms: "用户协议正文 Markdown",
    privacy: "隐私条款正文 Markdown",
  },

  /** 三个 select 字段的选项 label（键 = 字段 key → option value） */
  options: {
    language: { zh: "中文", en: "English", fr: "Français", de: "Deutsch" },
    theme: { light: "浅色 Light", dark: "深色 Dark", system: "跟随系统 System" },
    colorScheme: { blue: "蓝色系 Blue", green: "绿色系 Green", purple: "紫色系 Purple", orange: "橙色系 Orange" },
  },

  /** 设置面板 */
  panel: {
    loading: "正在加载设置…",
    loadFailed: "加载设置失败，请重试",
    loadNetwork: "网络异常，无法加载设置，请重试",
    retry: "重试",
    save: "保存修改",
    saving: "保存中…",
    noChanges: "没有修改",
    saved: "已保存并触发重新部署，约 1–2 分钟后生效",
    previewPrefix: "新部署预览：",
    vercelWarning: "未配置 VERCEL_TOKEN 或项目标识（VERCEL_PROJECT_ID / 项目名），保存会失败。",
    saveFailed: "保存失败，请重试",
    saveNetwork: "网络异常，保存失败，请稍后重试",
    /** {vars} 处拼接已写入的环境变量列表 */
    savedVars: "（已写入：{vars}）",
    /** 已写入变量列表的连接符 */
    listSep: "、",
    /** {label} 处为 tab 名，用于带未保存修改的 tab 的 aria-label */
    tabDirty: "{label}（有未保存的修改）",
  },

  /** 服务端回包 code → 本地化文案（优先于回包 message） */
  errors: {
    unknown_field: "未知字段",
    not_string: "字段值必须是字符串",
    invalid_language: "Language 只能是 zh、en、fr 或 de",
    invalid_theme: "Theme 只能是 light、dark 或 system",
    invalid_color_scheme: "Color Scheme 只能是 blue、green、purple 或 orange",
    invalid_nav: "导航必须是含 label 与 href 的 JSON 数组",
    invalid_footer: "页脚必须是 JSON 对象",
    invalid_favicon_svg: "Favicon SVG 不合法或包含不安全内容",
    invalid_logo_svg: "Logo SVG 不合法或包含不安全内容",
    too_long: "内容过长",
    vercel_not_configured:
      "缺少 VERCEL_TOKEN 或项目标识，无法写入 Vercel 配置（项目一般自动识别，本地或未开启系统变量时可手动设 NANOTION_VERCEL_PROJECT_ID）",
    vercel_api_error: "写入 Vercel 环境变量失败",
    redeploy_failed: "环境变量已写入，但触发重新部署失败",
    unauthorized: "请先登录",
    no_changes: "没有需要保存的修改",
    server_error: "服务器错误",
  },
};

const en = {
  pageTitle: "Admin · nanotion",
  brandTitle: "nanotion Admin",
  backToSite: "Back to site",
  logout: "Log out",
  loggingOut: "Logging out…",
  logoutFailed: "Couldn't log out, please try again later",

  config: {
    title: "The admin panel isn't set up yet",
    guide: "Add the following environment variables in your Vercel project settings, save, then redeploy:",
    env: {
      NANOTION_ADMIN_EMAIL: "Admin login email",
      NANOTION_ADMIN_PASSWORD: "Admin login password",
      VERCEL_TOKEN:
        "Vercel access token, used to write environment variables and trigger deployments; without it you can log in but not save",
    },
    notes: [
      "The email must be a full QQ or Gmail address (e.g. name@qq.com).",
      "Environment variable changes only take effect after a Redeploy.",
      "The project ID is detected from VERCEL_PROJECT_ID (or the project name) that Vercel injects automatically, so you normally don't need to set it; if the project doesn't expose system environment variables automatically, or you use a custom project, add NANOTION_VERCEL_PROJECT_ID manually; VERCEL_TEAM_ID is optional and can be omitted for personal projects.",
    ],
  },

  login: {
    title: "Sign in",
    email: "Email",
    password: "Password",
    submit: "Sign in",
    submitting: "Signing in…",
    hint: "Use a full QQ or Gmail address as the username; there's no forgot-password option on this page.",
    errors: {
      invalid_credentials: "Incorrect email or password",
      rate_limited: "Too many attempts, please try again in {seconds} seconds",
      admin_not_configured:
        "The admin isn't configured yet: set NANOTION_ADMIN_EMAIL and NANOTION_ADMIN_PASSWORD in the Vercel environment variables, then redeploy",
      server_error: "Server error",
      network_error: "Network error, please try again later",
      unknown: "Sign-in failed, please try again later",
    },
  },

  tabs: {
    appearance: "Appearance",
    basic: "Basics",
    nav: "Navigation & Footer",
    legal: "Legal",
  },

  fields: {
    language: "Language",
    theme: "Theme (light / dark)",
    colorScheme: "Color scheme",
    title: "Site title",
    description: "Site description",
    notionPageId: "Notion page link or ID",
    faviconSvg: "Favicon SVG source (browser tab icon)",
    logoSvg: "Logo SVG source (header brand icon)",
    nav: "Top navigation JSON array (each item has label and href)",
    footer: "Footer JSON object (with text and links)",
    headerHtml: "Custom header HTML",
    footerHtml: "Custom footer HTML",
    terms: "Terms of service (Markdown)",
    privacy: "Privacy policy (Markdown)",
  },

  options: {
    language: { zh: "中文", en: "English", fr: "Français", de: "Deutsch" },
    theme: { light: "Light", dark: "Dark", system: "System" },
    colorScheme: { blue: "Blue", green: "Green", purple: "Purple", orange: "Orange" },
  },

  panel: {
    loading: "Loading settings…",
    loadFailed: "Couldn't load settings, please retry",
    loadNetwork: "Network error — settings couldn't be loaded, please retry",
    retry: "Retry",
    save: "Save changes",
    saving: "Saving…",
    noChanges: "No changes",
    saved: "Saved and a redeploy has been triggered; it takes about 1–2 minutes to take effect",
    previewPrefix: "New deployment preview: ",
    vercelWarning: "VERCEL_TOKEN or a project identifier (VERCEL_PROJECT_ID / project name) isn't configured — saving will fail.",
    saveFailed: "Save failed, please retry",
    saveNetwork: "Network error — save failed, please try again later",
    savedVars: " (already written: {vars})",
    listSep: ", ",
    tabDirty: "{label} (unsaved changes)",
  },

  errors: {
    unknown_field: "Unknown field",
    not_string: "The field value must be a string",
    invalid_language: "Language must be zh, en, fr or de",
    invalid_theme: "Theme must be light, dark or system",
    invalid_color_scheme: "Color Scheme must be blue, green, purple or orange",
    invalid_nav: "Navigation must be a JSON array whose items have label and href",
    invalid_footer: "The footer must be a JSON object",
    invalid_favicon_svg: "The Favicon SVG is invalid or contains unsafe content",
    invalid_logo_svg: "The Logo SVG is invalid or contains unsafe content",
    too_long: "Content is too long",
    vercel_not_configured:
      "VERCEL_TOKEN or a project identifier is missing, so Vercel settings can't be written (the project is usually detected automatically; locally or without system variables you can set NANOTION_VERCEL_PROJECT_ID manually)",
    vercel_api_error: "Failed to write Vercel environment variables",
    redeploy_failed: "Environment variables were written, but triggering the redeploy failed",
    unauthorized: "Please sign in first",
    no_changes: "No changes to save",
    server_error: "Server error",
  },
};

const fr = {
  pageTitle: "Administration · nanotion",
  brandTitle: "Administration nanotion",
  backToSite: "Retour au site",
  logout: "Se déconnecter",
  loggingOut: "Déconnexion…",
  logoutFailed: "Échec de la déconnexion, veuillez réessayer plus tard",

  config: {
    title: "Le panneau d'administration n'est pas encore configuré",
    guide: "Ajoutez d'abord les variables d'environnement suivantes dans les paramètres du projet Vercel, enregistrez, puis redéployez :",
    env: {
      NANOTION_ADMIN_EMAIL: "E-mail de connexion à l'administration",
      NANOTION_ADMIN_PASSWORD: "Mot de passe de connexion à l'administration",
      VERCEL_TOKEN:
        "Jeton d'accès Vercel, utilisé pour écrire les variables d'environnement et déclencher les déploiements ; sans lui, la connexion fonctionne mais l'enregistrement non",
    },
    notes: [
      "L'e-mail doit être une adresse QQ ou Gmail complète (par ex. name@qq.com).",
      "Les modifications de variables d'environnement ne prennent effet qu'après un Redeploy.",
      "L'identifiant de projet est détecté via VERCEL_PROJECT_ID (ou le nom du projet) injecté automatiquement par Vercel ; il n'est généralement pas nécessaire de le renseigner. Si le projet n'expose pas automatiquement les variables d'environnement système, ou si vous utilisez un projet personnalisé, ajoutez NANOTION_VERCEL_PROJECT_ID manuellement ; VERCEL_TEAM_ID est facultatif et peut être omis pour un projet personnel.",
    ],
  },

  login: {
    title: "Connexion",
    email: "E-mail",
    password: "Mot de passe",
    submit: "Se connecter",
    submitting: "Connexion en cours…",
    hint: "Utilisez une adresse QQ ou Gmail complète comme identifiant ; aucune fonctionnalité « mot de passe oublié » n'est proposée sur cette page.",
    errors: {
      invalid_credentials: "E-mail ou mot de passe incorrect",
      rate_limited: "Trop de tentatives, veuillez réessayer dans {seconds} secondes",
      admin_not_configured:
        "L'administrateur n'est pas encore configuré : définissez NANOTION_ADMIN_EMAIL et NANOTION_ADMIN_PASSWORD dans les variables d'environnement Vercel, puis redéployez",
      server_error: "Erreur serveur",
      network_error: "Erreur réseau, veuillez réessayer plus tard",
      unknown: "Échec de la connexion, veuillez réessayer plus tard",
    },
  },

  tabs: {
    appearance: "Apparence",
    basic: "Base",
    nav: "Navigation et pied de page",
    legal: "Mentions légales",
  },

  fields: {
    language: "Langue",
    theme: "Thème (clair / sombre)",
    colorScheme: "Jeu de couleurs",
    title: "Titre du site",
    description: "Description du site",
    notionPageId: "Lien ou ID de page Notion",
    faviconSvg: "Code SVG du favicon (icône d'onglet)",
    logoSvg: "Code SVG du logo (icône de marque de l'en-tête)",
    nav: "Tableau JSON de la navigation (chaque entrée contient label et href)",
    footer: "Objet JSON du pied de page (avec text et links)",
    headerHtml: "En-tête HTML personnalisé",
    footerHtml: "Pied de page HTML personnalisé",
    terms: "Conditions d'utilisation (Markdown)",
    privacy: "Politique de confidentialité (Markdown)",
  },

  options: {
    language: { zh: "中文", en: "English", fr: "Français", de: "Deutsch" },
    theme: { light: "Clair", dark: "Sombre", system: "Système" },
    colorScheme: { blue: "Bleu", green: "Vert", purple: "Violet", orange: "Orange" },
  },

  panel: {
    loading: "Chargement des paramètres…",
    loadFailed: "Échec du chargement des paramètres, veuillez réessayer",
    loadNetwork: "Erreur réseau — impossible de charger les paramètres, veuillez réessayer",
    retry: "Réessayer",
    save: "Enregistrer",
    saving: "Enregistrement…",
    noChanges: "Aucune modification",
    saved: "Enregistré et un redéploiement a été déclenché ; la prise d'effet prend environ 1 à 2 minutes",
    previewPrefix: "Aperçu du nouveau déploiement : ",
    vercelWarning:
      "VERCEL_TOKEN ou un identifiant de projet (VERCEL_PROJECT_ID / nom du projet) n'est pas configuré — l'enregistrement échouera.",
    saveFailed: "Échec de l'enregistrement, veuillez réessayer",
    saveNetwork: "Erreur réseau — échec de l'enregistrement, veuillez réessayer plus tard",
    savedVars: " (écrit : {vars})",
    listSep: ", ",
    tabDirty: "{label} (modifications non enregistrées)",
  },

  errors: {
    unknown_field: "Champ inconnu",
    not_string: "La valeur du champ doit être une chaîne",
    invalid_language: "Language doit être zh, en, fr ou de",
    invalid_theme: "Theme doit être light, dark ou system",
    invalid_color_scheme: "Color Scheme doit être blue, green, purple ou orange",
    invalid_nav: "La navigation doit être un tableau JSON dont les éléments ont label et href",
    invalid_footer: "Le pied de page doit être un objet JSON",
    invalid_favicon_svg: "Le SVG du favicon est invalide ou contient du contenu non sûr",
    invalid_logo_svg: "Le SVG du logo est invalide ou contient du contenu non sûr",
    too_long: "Contenu trop long",
    vercel_not_configured:
      "VERCEL_TOKEN ou un identifiant de projet manque, la configuration Vercel ne peut pas être écrite (le projet est généralement détecté automatiquement ; en local ou sans variables système, vous pouvez définir NANOTION_VERCEL_PROJECT_ID manuellement)",
    vercel_api_error: "Échec de l'écriture des variables d'environnement Vercel",
    redeploy_failed: "Les variables d'environnement ont été écrites, mais le redéploiement n'a pas pu être déclenché",
    unauthorized: "Veuillez d'abord vous connecter",
    no_changes: "Aucune modification à enregistrer",
    server_error: "Erreur serveur",
  },
};

const de = {
  pageTitle: "Verwaltung · nanotion",
  brandTitle: "nanotion Verwaltung",
  backToSite: "Zurück zur Website",
  logout: "Abmelden",
  loggingOut: "Abmeldung…",
  logoutFailed: "Abmelden fehlgeschlagen, bitte später erneut versuchen",

  config: {
    title: "Das Verwaltungspanel ist noch nicht eingerichtet",
    guide: "Füge die folgenden Umgebungsvariablen in den Projekteinstellungen von Vercel hinzu, speichere und deploye danach neu:",
    env: {
      NANOTION_ADMIN_EMAIL: "E-Mail für die Admin-Anmeldung",
      NANOTION_ADMIN_PASSWORD: "Passwort für die Admin-Anmeldung",
      VERCEL_TOKEN:
        "Vercel-Zugangstoken, zum Schreiben von Umgebungsvariablen und Auslösen von Deployments; ohne ihn ist die Anmeldung möglich, das Speichern nicht",
    },
    notes: [
      "Die E-Mail-Adresse muss eine vollständige QQ- oder Gmail-Adresse sein (z. B. name@qq.com).",
      "Änderungen an Umgebungsvariablen wirken erst nach einem Redeploy.",
      "Die Projekt-ID wird über das von Vercel automatisch eingesetzte VERCEL_PROJECT_ID (oder den Projektnamen) erkannt und muss normalerweise nicht gesetzt werden; falls das Projekt die automatische Exposition von System-Umgebungsvariablen nicht aktiviert hat oder du ein eigenes Projekt nutzt, kannst du NANOTION_VERCEL_PROJECT_ID manuell hinzufügen; VERCEL_TEAM_ID ist optional und bei Privatprojekten nicht nötig.",
    ],
  },

  login: {
    title: "Anmelden",
    email: "E-Mail",
    password: "Passwort",
    submit: "Anmelden",
    submitting: "Anmeldung läuft…",
    hint: "Verwende eine vollständige QQ- oder Gmail-Adresse als Benutzername; auf dieser Seite gibt es keine Passwort-vergessen-Funktion.",
    errors: {
      invalid_credentials: "E-Mail oder Passwort falsch",
      rate_limited: "Zu viele Versuche, bitte in {seconds} Sekunden erneut versuchen",
      admin_not_configured:
        "Der Administrator ist noch nicht konfiguriert: Setze NANOTION_ADMIN_EMAIL und NANOTION_ADMIN_PASSWORD in den Umgebungsvariablen von Vercel und deploye danach neu",
      server_error: "Serverfehler",
      network_error: "Netzwerkfehler, bitte später erneut versuchen",
      unknown: "Anmeldung fehlgeschlagen, bitte später erneut versuchen",
    },
  },

  tabs: {
    appearance: "Darstellung",
    basic: "Basis",
    nav: "Navigation & Fußzeile",
    legal: "Rechtliches",
  },

  fields: {
    language: "Sprache",
    theme: "Design (hell / dunkel)",
    colorScheme: "Farbschema",
    title: "Titel der Website",
    description: "Beschreibung der Website",
    notionPageId: "Notion-Seitenlink oder -ID",
    faviconSvg: "Favicon-SVG-Quellcode (Browsertab-Icon)",
    logoSvg: "Logo-SVG-Quellcode (Marken-Icon im Header)",
    nav: "JSON-Array der Top-Navigation (jeder Eintrag mit label und href)",
    footer: "JSON-Objekt der Fußzeile (mit text und links)",
    headerHtml: "Eigenes Header-HTML",
    footerHtml: "Eigene Footer-HTML",
    terms: "Nutzungsbedingungen (Markdown)",
    privacy: "Datenschutzerklärung (Markdown)",
  },

  options: {
    language: { zh: "中文", en: "English", fr: "Français", de: "Deutsch" },
    theme: { light: "Hell", dark: "Dunkel", system: "System" },
    colorScheme: { blue: "Blau", green: "Grün", purple: "Lila", orange: "Orange" },
  },

  panel: {
    loading: "Einstellungen werden geladen…",
    loadFailed: "Einstellungen konnten nicht geladen werden, bitte erneut versuchen",
    loadNetwork: "Netzwerkfehler — Einstellungen konnten nicht geladen werden, bitte erneut versuchen",
    retry: "Erneut versuchen",
    save: "Änderungen speichern",
    saving: "Wird gespeichert…",
    noChanges: "Keine Änderungen",
    saved: "Gespeichert und ein Redeploy wurde ausgelöst; es dauert etwa 1–2 Minuten, bis es wirkt",
    previewPrefix: "Vorschau des neuen Deployments: ",
    vercelWarning:
      "VERCEL_TOKEN oder eine Projekt-Kennung (VERCEL_PROJECT_ID / Projektname) ist nicht konfiguriert — das Speichern wird fehlschlagen.",
    saveFailed: "Speichern fehlgeschlagen, bitte erneut versuchen",
    saveNetwork: "Netzwerkfehler — Speichern fehlgeschlagen, bitte später erneut versuchen",
    savedVars: " (geschrieben: {vars})",
    listSep: ", ",
    tabDirty: "{label} (ungespeicherte Änderungen)",
  },

  errors: {
    unknown_field: "Unbekanntes Feld",
    not_string: "Der Feldwert muss eine Zeichenkette sein",
    invalid_language: "Language muss zh, en, fr oder de sein",
    invalid_theme: "Theme muss light, dark oder system sein",
    invalid_color_scheme: "Color Scheme muss blue, green, purple oder orange sein",
    invalid_nav: "Die Navigation muss ein JSON-Array sein, dessen Einträge label und href haben",
    invalid_footer: "Die Fußzeile muss ein JSON-Objekt sein",
    invalid_favicon_svg: "Das Favicon-SVG ist ungültig oder enthält unsichere Inhalte",
    invalid_logo_svg: "Das Logo-SVG ist ungültig oder enthält unsichere Inhalte",
    too_long: "Inhalt zu lang",
    vercel_not_configured:
      "VERCEL_TOKEN oder eine Projekt-Kennung fehlt, die Vercel-Konfiguration kann nicht geschrieben werden (das Projekt wird normalerweise automatisch erkannt; lokal oder ohne Systemvariablen kannst du NANOTION_VERCEL_PROJECT_ID manuell setzen)",
    vercel_api_error: "Fehler beim Schreiben der Vercel-Umgebungsvariablen",
    redeploy_failed: "Umgebungsvariablen wurden geschrieben, aber das Auslösen des Redeploys ist fehlgeschlagen",
    unauthorized: "Bitte zuerst anmelden",
    no_changes: "Keine Änderungen zum Speichern",
    server_error: "Serverfehler",
  },
};

const TABLES = { zh, en, fr, de };

/** 深合并：extra 缺键时保留 base（zh）里的键，保证四语言键集一致 */
function merge(base, extra) {
  const out = { ...base };
  for (const key of Object.keys(extra)) {
    const b = base[key];
    const e = extra[key];
    out[key] =
      b && typeof b === "object" && !Array.isArray(b) && e && typeof e === "object" && !Array.isArray(e)
        ? merge(b, e)
        : e;
  }
  return out;
}

/** 按语言取后台文案表；未知语言回落 zh。同一语言恒返回同一对象引用（可安全用作 useEffect 依赖） */
const cache = {};
export function adminStrings(lang) {
  const key = Object.prototype.hasOwnProperty.call(TABLES, lang) ? lang : "zh";
  if (!cache[key]) cache[key] = key === "zh" ? zh : merge(zh, TABLES[key]);
  return cache[key];
}
