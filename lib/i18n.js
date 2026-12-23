/**
 * 前端文案表（i18n）。
 * 四种语言：zh / en / fr / de。lang 严格等于表中语言代码时给对应表，未知或空一律回落中文表。
 * 四张表键集完全相同（17 个键），除 setupStep2Bullets 是长度为 3 的字符串数组外全是字符串。
 *
 * Frontend copy tables (i18n).
 * Four languages: zh / en / fr / de. An exact language code returns that table; anything else falls back to the Chinese table.
 * All four tables share the same key set (17 keys); everything is a string except setupStep2Bullets, an array of 3 strings.
 *
 * Frontend-Texttabellen (i18n).
 * Vier Sprachen: zh / en / fr / de. Ein exakter Sprachcode liefert die zugehörige Tabelle; alles andere fällt auf die chinesische Tabelle zurück.
 * Alle vier Tabellen haben denselben Schlüsselsatz (17 Schlüssel); alles sind Zeichenketten außer setupStep2Bullets, ein Array mit 3 Zeichenketten.
 *
 * Tableaux de texte de l'interface (i18n).
 * Quatre langues : zh / en / fr / de. Un code de langue exact renvoie le tableau correspondant ; tout autre valeur revient au tableau chinois.
 * Les quatre tableaux ont exactement les mêmes clés (17 clés) ; tout est chaîne de caractères sauf setupStep2Bullets, un tableau de 3 chaînes.
 */

const ZH = {
  // 页脚条款 / 隐私链接文字
  terms: "条款",
  privacy: "隐私",
  termsTitle: "用户协议",
  privacyTitle: "隐私条款",
  backHome: "← 返回首页",

  // 抓取失败提示
  errorTitle: "无法读取 Notion 页面",
  errorBody:
    "请确认你的 Notion 页面已通过 Share → 开放到网络（Share to web）公开，并检查 Vercel 环境变量 NOTION_PAGE_ID 里的链接：整条分享链接、带横线 ID、裸 32 位 ID 均可，关键是末尾要有那串 32 位页面 ID。",

  // 未配置引导页
  setupTitle: "👋 欢迎来到 nanotion",
  setupLead: "这是一份未配置的示例站点。三步即可拥有你自己的 Notion 极简站：",
  setupStep1:
    "在 Notion 里新建一个页面（或直接用你现有的笔记首页），右上角 Share → 开放到网络（Share to web），再点 Copy link（复制链接）。",
  setupStep2:
    "在 Vercel 项目的 Settings → Environment Variables 里加一条 NOTION_PAGE_ID，值就是上一步复制的链接（根页标题会直接作为站点标题），然后 Redeploy。",
  setupStep2Bullets: [
    "NOTION_PAGE_ID 支持四种写法，任选其一：整条分享链接 https://你的名字.notion.site/页面标题-6b7b70b4…15b01、app.notion.com / notion.so 链接、带横线 ID 6b7b70b4-90a5-4755-911a-b872b1215b01、或裸 32 位 ID 6b7b70b490a54755911ab872b1215b01。",
    "起作用的是链接末尾那段 32 位十六进制字符串；标题前缀改了也不影响，直接粘贴整条链接最稳妥。",
    "没找到链接？任意 Notion 页面浏览器地址栏末尾的那串 ID 也可以用——但 Share to web 必须开启，否则抓不到内容。",
  ],
  setupStep3:
    "在 Notion 根页面下新建一级子页面，标题写成「uri:标题」（冒号可用半角 : 或全角 ：）——冒号前的英文是路由（例如 index 对应 /index），冒号后是页面标题与导航名；第一个子页面就是站点首页，顶部导航由这些子页面自动生成。最多读取前 20 个一级子页面。",
  noChildrenTitle: "站点还没有可用的子页面",
  noChildrenBody:
    "请在 Notion 根页面下新建一级子页面，标题写成「uri:标题」（冒号可用半角 : 或全角 ：）——冒号前的英文是路由（例如 index 对应 /index），冒号后是页面标题与导航名；第一个子页面就是站点首页，顶部导航由这些子页面自动生成。最多读取前 20 个一级子页面。",
  setupOutro:
    "nanotion 专为免费版 Notion 设计：正文放 Notion，站点设置放 Vercel 环境变量，GitHub 只存代码——Notion 的 1000 块额度、仓库的 push、平台的部署各省到最少。",
  setupLocal:
    "本地开发预览同样只用环境变量，配置不进任何文件：NOTION_PAGE_ID=你的链接 npm run dev（也可写进 .env.local，该文件已被 gitignore）。",
};

const EN = {
  // Footer legal links
  terms: "Terms",
  privacy: "Privacy",
  termsTitle: "Terms of Service",
  privacyTitle: "Privacy Policy",
  backHome: "← Back to home",

  // Fetch failure message
  errorTitle: "Couldn't read the Notion page",
  errorBody:
    "Make sure your Notion page is shared to the web (Share → Share to web), and check the link in the Vercel environment variable NOTION_PAGE_ID: a full share link, a hyphenated ID, or a bare 32-character ID all work — what matters is the 32-character page ID at the end.",

  // Setup guide for an unconfigured site
  setupTitle: "👋 Welcome to nanotion",
  setupLead: "This is an unconfigured demo site. Three steps and you'll have your own minimal Notion site:",
  setupStep1:
    "In Notion, create a new page (or just use your existing notes home), hit Share → Share to web in the top-right corner, then click Copy link.",
  setupStep2:
    "Add a NOTION_PAGE_ID entry in your Vercel project's Settings → Environment Variables, with the value being the link you copied in the previous step (the root page's title doubles as the site title), then Redeploy.",
  setupStep2Bullets: [
    "NOTION_PAGE_ID accepts four formats, pick any one: a full share link https://your-name.notion.site/Page-Title-6b7b70b4…15b01, an app.notion.com / notion.so link, a hyphenated ID 6b7b70b4-90a5-4755-911a-b872b1215b01, or a bare 32-character ID 6b7b70b490a54755911ab872b1215b01.",
    "What actually matters is the 32-character hex string at the end of the link; changing the title prefix has no effect, so pasting the whole link is the safest bet.",
    "No link handy? The ID at the end of any Notion page's browser address bar works too — but Share to web must be enabled, otherwise the content can't be fetched.",
  ],
  setupStep3:
    "Create a top-level child page under your Notion root page, titling it \"uri:Title\" (the colon may be half-width : or full-width ：) — the English text before the colon is the route (for example index maps to /index), the text after it is the page title and nav name; the first child page is the site's home page, and the top navigation is generated from these child pages automatically. Only the first 20 top-level child pages are read.",
  noChildrenTitle: "This site has no usable child pages yet",
  noChildrenBody:
    "Create a top-level child page under your Notion root page, titling it \"uri:Title\" (the colon may be half-width : or full-width ：) — the English text before the colon is the route (for example index maps to /index), the text after it is the page title and nav name; the first child page is the site's home page, and the top navigation is generated from these child pages automatically. Only the first 20 top-level child pages are read.",
  setupOutro:
    "nanotion is designed for free-plan Notion: content lives in Notion, site settings live in Vercel environment variables, and GitHub only stores code — so Notion's 1000-block quota, repo pushes, and platform deployments are all minimized.",
  setupLocal:
    "Local development preview also uses only environment variables; nothing goes into files: NOTION_PAGE_ID=your-link npm run dev (or write it into .env.local, which is already gitignored).",
};

const FR = {
  // Liens légaux du pied de page
  terms: "Conditions",
  privacy: "Confidentialité",
  termsTitle: "Conditions d'utilisation",
  privacyTitle: "Politique de confidentialité",
  backHome: "← Retour à l'accueil",

  // Message d'échec de récupération
  errorTitle: "Impossible de lire la page Notion",
  errorBody:
    "Assurez-vous que votre page Notion est partagée sur le web (Share → Share to web), et vérifiez le lien dans la variable d'environnement Vercel NOTION_PAGE_ID : un lien de partage complet, un ID avec tirets ou un ID brut de 32 caractères conviennent — l'essentiel est l'ID de page de 32 caractères à la fin.",

  // Guide de configuration d'un site non configuré
  setupTitle: "👋 Bienvenue sur nanotion",
  setupLead: "Ceci est un site de démonstration non configuré. Trois étapes et vous aurez votre propre site Notion minimaliste :",
  setupStep1:
    "Dans Notion, créez une nouvelle page (ou utilisez simplement votre page d'accueil de notes existante), cliquez sur Share → Share to web en haut à droite, puis sur Copy link.",
  setupStep2:
    "Ajoutez une entrée NOTION_PAGE_ID dans les Settings → Environment Variables de votre projet Vercel, avec comme valeur le lien copié à l'étape précédente (le titre de la page racine sert de titre du site), puis cliquez sur Redeploy.",
  setupStep2Bullets: [
    "NOTION_PAGE_ID accepte quatre formats, choisissez-en un : un lien de partage complet https://votre-nom.notion.site/Titre-de-la-page-6b7b70b4…15b01, un lien app.notion.com / notion.so, un ID avec tirets 6b7b70b4-90a5-4755-911a-b872b1215b01, ou un ID brut de 32 caractères 6b7b70b490a54755911ab872b1215b01.",
    "L'essentiel est la chaîne hexadécimale de 32 caractères à la fin du lien ; changer le préfixe du titre n'a aucun effet, donc coller le lien complet reste le plus sûr.",
    "Pas de lien sous la main ? L'ID à la fin de la barre d'adresse de n'importe quelle page Notion fonctionne aussi — mais Share to web doit être activé, sinon le contenu ne peut pas être récupéré.",
  ],
  setupStep3:
    "Créez une sous-page de premier niveau sous la page racine Notion, intitulée « uri:Titre » (les deux-points peuvent être demi-larges : ou pleins ：) — la partie anglaise avant les deux-points est la route (par exemple index correspond à /index), la partie après est le titre de la page et le libellé de navigation ; la première sous-page devient la page d'accueil du site, et la navigation supérieure est générée automatiquement à partir de ces sous-pages. Seules les 20 premières sous-pages de premier niveau sont lues.",
  noChildrenTitle: "Le site n'a pas encore de sous-pages utilisables",
  noChildrenBody:
    "Créez une sous-page de premier niveau sous la page racine Notion, intitulée « uri:Titre » (les deux-points peuvent être demi-larges : ou pleins ：) — la partie anglaise avant les deux-points est la route (par exemple index correspond à /index), la partie après est le titre de la page et le libellé de navigation ; la première sous-page devient la page d'accueil du site, et la navigation supérieure est générée automatiquement à partir de ces sous-pages. Seules les 20 premières sous-pages de premier niveau sont lues.",
  setupOutro:
    "nanotion est conçu pour l'offre gratuite de Notion : le contenu vit dans Notion, les réglages du site vivent dans les variables d'environnement Vercel, et GitHub ne stocke que le code — le quota de 1000 blocs de Notion, les pushes du dépôt et les déploiements de la plateforme sont ainsi tous minimisés.",
  setupLocal:
    "L'aperçu en développement local utilise aussi uniquement des variables d'environnement, rien n'est écrit dans des fichiers : NOTION_PAGE_ID=votre-lien npm run dev (ou écrivez-le dans .env.local, fichier déjà ignoré par git).",
};

const DE = {
  // Rechtliche Links im Fußbereich
  terms: "Bedingungen",
  privacy: "Datenschutz",
  termsTitle: "Nutzungsbedingungen",
  privacyTitle: "Datenschutzerklärung",
  backHome: "← Zurück zur Startseite",

  // Meldung bei fehlgeschlagenem Abruf
  errorTitle: "Notion-Seite konnte nicht gelesen werden",
  errorBody:
    "Stellen Sie sicher, dass Ihre Notion-Seite für das Web freigegeben ist (Share → Share to web), und prüfen Sie den Link in der Vercel-Umgebungsvariable NOTION_PAGE_ID: Ein vollständiger Freigabelink, eine ID mit Bindestrichen oder eine nackte 32-stellige ID funktionieren — entscheidend ist die 32-stellige Seiten-ID am Ende.",

  // Einrichtungsanleitung für eine unkonfigurierte Site
  setupTitle: "👋 Willkommen bei nanotion",
  setupLead: "Dies ist eine unkonfigurierte Demo-Site. In drei Schritten haben Sie Ihre eigene minimalistische Notion-Site:",
  setupStep1:
    "Erstellen Sie in Notion eine neue Seite (oder verwenden Sie einfach Ihre vorhandene Notiz-Startseite), klicken Sie oben rechts auf Share → Share to web und dann auf Copy link.",
  setupStep2:
    "Fügen Sie in den Settings → Environment Variables Ihres Vercel-Projekts einen Eintrag NOTION_PAGE_ID mit dem Link aus dem vorherigen Schritt hinzu (der Titel der Stammseite dient als Titel der Site), und klicken Sie dann auf Redeploy.",
  setupStep2Bullets: [
    "NOTION_PAGE_ID akzeptiert vier Formate, wählen Sie beliebig eine davon: einen vollständigen Freigabelink https://ihr-name.notion.site/Seitentitel-6b7b70b4…15b01, einen app.notion.com / notion.so-Link, eine ID mit Bindestrichen 6b7b70b4-90a5-4755-911a-b872b1215b01 oder eine nackte 32-stellige ID 6b7b70b490a54755911ab872b1215b01.",
    "Entscheidend ist die 32-stellige Hexadezimalzeichenkette am Ende des Links; der Titelpräfix lässt sich ändern, ohne dass sich etwas ändert — am sichersten ist es, den gesamten Link einzufügen.",
    "Kein Link zur Hand? Die ID am Ende der Browser-Adressleiste einer beliebigen Notion-Seite funktioniert auch — aber Share to web muss aktiviert sein, sonst lässt sich der Inhalt nicht abrufen.",
  ],
  setupStep3:
    "Legen Sie unter Ihrer Notion-Stammseite eine Unterseite erster Ebene an und schreiben Sie den Titel als „uri:Titel“ (der Doppelpunkt kann halb : oder ganz ： sein) — der englische Text vor dem Doppelpunkt ist die Route (z. B. index entspricht /index), der Text danach ist der Seitentitel und der Navigationsname; die erste Unterseite wird die Startseite, und die obere Navigation wird automatisch aus diesen Unterseiten erzeugt. Es werden nur die ersten 20 Unterseiten erster Ebene gelesen.",
  noChildrenTitle: "Diese Website hat noch keine verwendbaren Unterseiten",
  noChildrenBody:
    "Legen Sie unter Ihrer Notion-Stammseite eine Unterseite erster Ebene an und schreiben Sie den Titel als „uri:Titel“ (der Doppelpunkt kann halb : oder ganz ： sein) — der englische Text vor dem Doppelpunkt ist die Route (z. B. index entspricht /index), der Text danach ist der Seitentitel und der Navigationsname; die erste Unterseite wird die Startseite, und die obere Navigation wird automatisch aus diesen Unterseiten erzeugt. Es werden nur die ersten 20 Unterseiten erster Ebene gelesen.",
  setupOutro:
    "nanotion ist für den kostenlosen Notion-Plan gedacht: Inhalt lebt in Notion, Site-Einstellungen leben in Vercel-Umgebungsvariablen und GitHub speichert nur den Code — so werden sowohl das 1000-Block-Kontingent von Notion als auch Pushes ins Repo und Plattform-Deploys minimiert.",
  setupLocal:
    "Die lokale Entwicklungsvorschau nutzt ebenfalls nur Umgebungsvariablen, nichts landet in Dateien: NOTION_PAGE_ID=Ihr-Link npm run dev (oder schreiben Sie es in .env.local, die bereits von git ignoriert wird).",
};

export const LANGUAGES = ["zh", "en", "fr", "de"];

const TABLES = { zh: ZH, en: EN, fr: FR, de: DE };

/**
 * 把语言代码映射成 <html lang> 属性值。
 * @param {string} lang 语言代码
 * @returns {string} zh → "zh-CN"，en → "en"，fr → "fr"，de → "de"，非法或空一律 "zh-CN"
 */
export function htmlLang(lang) {
  if (lang === "en") return "en";
  if (lang === "fr") return "fr";
  if (lang === "de") return "de";
  return "zh-CN";
}

/**
 * 取指定语言的界面文案表。
 * @param {string} lang 语言代码，属于 "zh" / "en" / "fr" / "de" 时返回对应表，未知一律回落 zh 表。
 * @returns {object} 文案表（17 个键）
 */
export function uiStrings(lang) {
  return TABLES[lang] || ZH;
}
