/**
 * 前端文案表（i18n）。
 * 只有一处分支：lang 严格等于 "en" 时给英文表，其余一律给中文表。
 * 两张表键集完全相同（12 个键），除 setupStep2Bullets 是长度为 3 的字符串数组外全是字符串。
 */

const ZH = {
  // 页脚条款 / 隐私链接文字
  terms: "条款",
  privacy: "隐私",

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
    "在 Vercel 项目的 Settings → Environment Variables 里加一条 NOTION_PAGE_ID，值就是上一步复制的链接（站点名称、文章索引等整份设置也可以塞进一条 NANOTION_CONFIG），然后 Redeploy。",
  setupStep2Bullets: [
    "NOTION_PAGE_ID 支持四种写法，任选其一：整条分享链接 https://你的名字.notion.site/页面标题-6b7b70b4…15b01、app.notion.com / notion.so 链接、带横线 ID 6b7b70b4-90a5-4755-911a-b872b1215b01、或裸 32 位 ID 6b7b70b490a54755911ab872b1215b01。",
    "起作用的是链接末尾那段 32 位十六进制字符串；标题前缀改了也不影响，直接粘贴整条链接最稳妥。",
    "没找到链接？任意 Notion 页面浏览器地址栏末尾的那串 ID 也可以用——但 Share to web 必须开启，否则抓不到内容。",
  ],
  setupStep3: "此后改内容只在 Notion 里改——新文章首次被访问时会自动上线，不用碰 GitHub。",
  setupOutro:
    "nanotion 专为免费版 Notion 设计：正文放 Notion，站点设置放 Vercel 环境变量，GitHub 只存代码——Notion 的 1000 块额度、仓库的 push、平台的部署各省到最少。",
  setupLocal:
    "本地开发预览同样只用环境变量，配置不进任何文件：NOTION_PAGE_ID=你的链接 npm run dev（也可写进 .env.local，该文件已被 gitignore）。",
};

const EN = {
  // Footer legal links
  terms: "Terms",
  privacy: "Privacy",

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
    "In your Vercel project's Settings → Environment Variables, add NOTION_PAGE_ID with the link you copied in the previous step (you can also put the whole site config into a single variable named NANOTION_CONFIG), then Redeploy.",
  setupStep2Bullets: [
    "NOTION_PAGE_ID accepts four formats, pick any one: a full share link https://your-name.notion.site/Page-Title-6b7b70b4…15b01, an app.notion.com / notion.so link, a hyphenated ID 6b7b70b4-90a5-4755-911a-b872b1215b01, or a bare 32-character ID 6b7b70b490a54755911ab872b1215b01.",
    "What actually matters is the 32-character hex string at the end of the link; changing the title prefix has no effect, so pasting the whole link is the safest bet.",
    "No link handy? The ID at the end of any Notion page's browser address bar works too — but Share to web must be enabled, otherwise the content can't be fetched.",
  ],
  setupStep3: "From then on, edit content only in Notion — a new post goes live the first time it is visited, no GitHub needed.",
  setupOutro:
    "nanotion is designed for free-plan Notion: content lives in Notion, site settings live in Vercel environment variables, and GitHub only stores code — so Notion's 1000-block quota, repo pushes, and platform deployments are all minimized.",
  setupLocal:
    "Local development preview also uses only environment variables; nothing goes into files: NOTION_PAGE_ID=your-link npm run dev (or write it into .env.local, which is already gitignored).",
};

/**
 * 取指定语言的界面文案表。
 * @param {string} lang 语言代码，严格等于 "en" 时返回英文表，其余返回中文表。
 * @returns {object} 文案表（12 个键）
 */
export function uiStrings(lang) {
  return lang === "en" ? EN : ZH;
}
