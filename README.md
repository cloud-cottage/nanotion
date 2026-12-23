# nanotion

> Nano Notion —— 把 Notion 公开页变成极简个人站，**专为免费版 Notion 的 block 额度而生**。

受 [NotionNext](https://github.com/notionnext-org/NotionNext) 启发：Fork 本仓库 → 填上你的 Notion 地址 → 部署，就能看到自己的网站。
但 nanotion 走的是另一条路线，三个地方各管各的、各省各的：

| 存放位置 | 内容 | 更新频率 |
| --- | --- | --- |
| **Notion** | 只有正文 | 每天都在写（只耗正文本身该耗的 block） |
| **Vercel 环境变量** | 图标/页脚等设置（站点标题、导航与站点图标直接在 Notion 里改） | 偶尔改，在网页控制台改，**不用 git push** |
| **GitHub** | 只有 nanotion 代码 | fork 一次，之后基本不再动 |

## 为什么

Notion 免费版对单个页面的 block 数量有限制，内容一多就容易超量、被迫付费。常见的 Notion 建站方案会把文章标题、标签、分类、摘要、站点配置都塞进 Notion 数据库，这些都会消耗 block。

nanotion 的思路是**职责分离**：favicon、页脚等设置全部放 Vercel 环境变量（站点标题取自 Notion 根页标题，导航由根页一级子页面自动生成，见[站点结构](#站点结构根页标题--一级子页面即站点子页面)），Notion 里每篇文章就是**一个纯正文页面**，一克多余的 block 都不占。

## 快速开始

1. **Fork** 本仓库到你的 GitHub 账号。
2. 去 [Vercel](https://vercel.com) 导入这个 fork —— 先导入，此时构建出来是引导页，没关系。
3. 在 Notion 里建一个页面（或用你现有的笔记首页），右上角 **Share → 开放到网络**，复制链接。
4. 在 Vercel 项目的 **Settings → Environment Variables** 添加：

   | 变量名 | 值 |
   | --- | --- |
   | `NOTION_PAGE_ID` | 粘贴你的 notion.site 链接或页面 ID |

   到这里其实已经能跑：根页面的**一级子页面会被自动发现**——子页面标题写成 `uri:标题`（如 `index:首页`）就成为站点子页面与路由，详见[站点结构](#站点结构根页标题--一级子页面即站点子页面)。想要更多定制（图标、页脚等），见下方[配置详解](#配置详解)，或把整份 JSON 塞进一条 `NANOTION_CONFIG`。

5. 点 **Redeploy**（环境变量改动只对新部署生效），网站即上线。**全程没有向仓库提交过任何文件。**

## 日常更新

| 想做什么 | 怎么做 | 碰 GitHub？ | 触发部署？ |
| --- | --- | --- | --- |
| 改某篇文章正文 | Notion 里直接改 | ❌ | ❌（ISR 到 `revalidate` 间隔自动生效） |
| **写一篇新文章** | Notion 根页面下新建子页面（标题写成 `uri:标题`） | ❌ | ❌（首次被访问时按需渲染并缓存） |
| 改站点标题/导航/页面 | Notion 里改（根页标题、子页面标题） | ❌ | ❌（ISR 到 `revalidate` 间隔自动生效） |
| 改图标/页脚等设置 | Vercel 控制台改变量 → Redeploy | ❌ | ✅（在网页上点，不 push） |
| 升级 nanotion 代码 | 从上游拉取更新 | 仅此时 | 自动 |

> 配好[在线管理后台](#在线管理后台管理员登录)后，「改图标/页脚等设置」这一步也可以在 `/admin` 里点保存完成（仍会触发一次重新部署，约 1–2 分钟生效）；站点标题与导航在 Notion 里改即可，不走后台。

> 可选进阶：在 Vercel **Settings → Git → Deploy Hooks** 生成一个 URL，之后用一个 cron 服务或书签定时 POST 它，即可"改完 Notion 一键全站刷新"，同样不碰 GitHub。

## 配置详解

### `NOTION_PAGE_ID` 在哪里拿、长什么样

**在哪拿**：打开你想作为站点首页的那个 Notion 页面 → 右上角 **Share（分享）** → 打开 **Share to web（开放到网络）**（这一步必须做，没公开网站就抓不到内容）→ 点 **Copy link（复制链接）**。复制到的整条链接直接粘贴进去就行。

**支持四种写法**，任选其一，解析结果相同：

| 写法 | 示例 |
| --- | --- |
| 分享链接 `notion.site`（开启公开后最常见） | `https://panpia.notion.site/Pan-Pacific-Islands-Allieance-43d3d38642c980ff858bcf172d319a89` |
| 新版客户端链接 `app.notion.com` | `https://app.notion.com/p/panpia/页面标题-43d3d38642c980ff858bcf172d319a89?source=copy_link` |
| 老版链接 `notion.so` | `https://www.notion.so/My-Site-6b7b70b490a54755911ab872b1215b01` |
| 带横线的页面 ID | `43d3d386-42c9-80ff-858b-cf172d319a89` |
| 裸 32 位页面 ID | `43d3d38642c980ff858bcf172d319a89` |

真正起作用的是链接**末尾的 32 位十六进制字符串**；前面的 `Pan-Pacific-Islands-…` 只是页面标题生成的可读前缀，你改标题它会变，但 nanotion 只认末尾的 ID——所以**粘贴整条链接永远不会错**。链接尾巴上的 `?source=copy_link`、`?pvs=25` 之类参数也会被自动忽略。

> **新版 Notion 工作区提示**：如果你复制出来的是 `app.notion.com/p/…` 这种链接，照贴不误——nanotion 会自动改从你站点的公开域名（`xxx.notion.site`）取数据。但**必须先 Share → 开放到网络**；只在 app.notion.com 里能看到、没有公开链接的页面，匿名取数一定失败（接口返回 `publicAccessRole: none`）。

> 页面 ID 也可以不经过 Share 菜单获取：任意 Notion 页面 URL 末尾的那串就是。但**无论哪种方式拿到 ID，Share to web 都必须开启**，否则部署时取数为空、站点回落到引导页。

所有字段**只**写在环境变量里（Vercel：Settings → Environment Variables）。站点定制化数据不进 git、也不存本地文件——nanotion 运行时只读环境变量；本地开发同样用环境变量注入，见[本地开发](#本地开发)。

| 字段 | 环境变量 | 说明 |
|---|---|---|
| `notionPageId` | `NOTION_PAGE_ID` | 站点根页面。支持 32 位 ID、带横线 ID、或整条 `notion.site`/`notion.so` 链接。根页面下的**一级子页面会自动被抓取并生成路由**（标题写成 `uri:标题`，见[站点结构](#站点结构根页标题--一级子页面即站点子页面)）。 |
| `title` | `NANOTION_TITLE` | **已弃用**：站点标题改取 Notion 根页（`NOTION_PAGE_ID` 对应页面）的标题；仅在根页取不到（拉取失败或标题为空）时回落旧的 `NANOTION_TITLE`（别名 `SITE_TITLE`），再没有则用 `nanotion`。后台的 `title` 字段已删除。 |
| `description` | `NANOTION_DESCRIPTION` | SEO 描述。 |
| `language` | `NANOTION_LANGUAGE`（别名 `SITE_LANGUAGE`） | 站点语言，只能是 `zh` / `en` / `fr` / `de`，默认 `zh`。影响范围：html 的 `lang` 属性（`zh-CN` / `en` / `fr` / `de`）、页脚条款与隐私链接文字、`/terms` 与 `/privacy` 页面标题与默认正文（未配置 `NANOTION_TERMS` / `NANOTION_PRIVACY` 时按语言取默认文本）、子页面「返回首页」文案、首页抓取失败提示与未配置引导页、管理员登录模态框；**Notion 正文内容不会被翻译**。 |
| `theme` | `NANOTION_THEME`（别名 `SITE_THEME`） | 日间夜间模式，即站点外观的浅色/深色，只能是 `light`、`dark` 或 `system`，默认 `light`；`system` 跟随系统深浅色。**只控制浅色/深色外观（日间夜间模式）**，不改变品牌色。 |
| `colorScheme` | `NANOTION_COLOR_SCHEME`（别名 `SITE_COLOR_SCHEME`） | **色系主题**：只能是 `blue`、`green`、`purple`、`orange` 四者之一，默认 `blue`（即原来的蓝色 `#1f6feb`，存量站点不变）。只控制主色（链接/按钮/描边 `--accent`）、悬停强调色 `--accent-hover`、柔和浅底辅助色 `--accent-soft`、主色上的前景文字 `--accent-fg` 这些**品牌色令牌**，不改变背景/文字/边框这些明暗令牌，也不改变浅色/深色外观。生效方式是写到 `html` 元素的 `data-color-scheme` 属性上。**与 `theme` 是两个独立维度、可任意组合**（例如 日间 + 紫系、夜间 + 绿系）。 |
| `faviconSvg` | `NANOTION_FAVICON_SVG`（别名 `SITE_FAVICON_SVG`） | **已不再由后台维护**（后台 11 个字段里没有它）：站点图标默认取 **Notion 根页图标**（在 Notion 里给根页设置 page icon，见下文「图标定制」）；本变量仅当根页无图标时作回落，优先在 Notion 里给根页设图标。 |
| `logoSvg` | `NANOTION_LOGO_SVG`（别名 `SITE_LOGO_SVG`） | **整段 SVG 源码**，页头品牌图标，见下文「图标定制」；**不填则跟随根页图标**。 |
| `terms` | `NANOTION_TERMS` | 用户协议正文（Markdown），渲染在 `/terms`；不填显示按 `language` 取的内置默认文本。 |
| `privacy` | `NANOTION_PRIVACY` | 隐私条款正文（Markdown），渲染在 `/privacy`；不填显示按 `language` 取的内置默认文本。 |
| `revalidate` | `NANOTION_REVALIDATE` | **程序内部值，后台不再展示**：内容缓存再验证固定默认 300 秒（改完 Notion 内容最迟 5 分钟生效），无需也无法在后台定制；旧环境变量 `NANOTION_REVALIDATE` 仍会被读取生效（老部署不受影响），一般无需设置。 |
| `maxCrawlPages` | `NANOTION_MAX_CRAWL_PAGES` | 自动发现子页面的数量上限。 |
| `posts[]` | `NANOTION_POSTS`（JSON 数组） | **已不再生效**：不再参与页面路由，首页也不再展示旧文章列表（文章请用根页一级子页面，标题写成 `uri:标题`，见[站点结构](#站点结构根页标题--一级子页面即站点子页面)）。 |
| `pages[]` | `NANOTION_PAGES`（JSON 数组） | **已不再生效**：不再生成页面路由，独立页面（关于我、作品等）请用根页一级子页面（`uri:标题`）组织。 |
| `nav[]` | `NANOTION_NAV`（JSON 数组） | **已不再生效**：顶部导航只由根页一级子页面自动生成，本配置不再读取（后台的 `nav` 字段已删除）。 |
| `footer` | `NANOTION_FOOTER`（JSON） | 自定义页脚，不填则自动生成。 |
| `headerHtml` | `NANOTION_HEADER_HTML` | **整块替换页头 HTML**，见下文「自定义页头/页脚 HTML」。 |
| `footerHtml` | `NANOTION_FOOTER_HTML` | **整块替换页脚 HTML**。 |

### 自定义页头/页脚 HTML（直接粘贴进 Vercel）

`NANOTION_HEADER_HTML` / `NANOTION_FOOTER_HTML` 的值就是**原样输出的 HTML 片段**，适合想要完全掌控页头页脚（自加 logo、社交图标、备案信息、统计脚本等）的场景。填了它就**整块替换**默认结构（含站点标题、导航、页脚生成的部分）；不填则维持默认。

片段里复用 `site-header`、`brand`、`site-nav`、`site-footer` 这几个类名即可自动继承 nanotion 的内置样式（含移动端适配）。

`NANOTION_HEADER_HTML` 示例——整段复制粘贴到 Vercel 环境变量的 Value 框：

```html
<header class="site-header">
  <a class="brand" href="/">
    <img src="https://www.notion.so/images/logo-square.png" alt="logo" />
    <span>潘 pia 的小站</span>
  </a>
  <nav class="site-nav">
    <ul>
      <li><a href="/">首页</a></li>
      <li><a href="/about">关于</a></li>
      <li><a href="https://github.com/yourname" target="_blank">GitHub</a></li>
    </ul>
  </nav>
</header>
```

`NANOTION_FOOTER_HTML` 示例（只写内容片段，外层 `<footer>` 结构和署名自动保留）：

```html
<span>© 2026 潘 pia · 保留所有权利</span>
<span>
  <a href="https://github.com/yourname" target="_blank">GitHub</a> ·
  <a href="mailto:me@example.com">邮件</a> ·
  <a href="/rss.xml">RSS</a>
</span>
```

两点注意：

- **署名固定保留**：页脚末尾的 `Powered by nanotion` 由代码自动追加，默认页脚和自定义 `NANOTION_FOOTER_HTML` 都一样——你的片段里**不要**再包 `<footer>` 标签、也不必手写署名，nanotion 靠这个署名获得传播。其中 `nanotion` **不再是外链，而是一个按钮**：点击弹出管理员登录模态框（弹窗底部显示 nanotion 版本号，取自 package.json 的 `version`、仓库链接 github.com/cloud-cottage/nanotion 与 MIT License），登录后进入 `/admin`，见[在线管理后台](#在线管理后台管理员登录)。
- **链接用 `<a href>` 而不是 Next.js 的 `<Link>`**——这段 HTML 是原样输出的，站内跳转用普通 `<a>` 即可（浏览器整页跳转，静态站无感）。
- 放统计脚本（如 `<script>` 标签）同样支持，但请只放**你自己信任的代码**，它会出现在每一个页面上。

也可以塞进 `NANOTION_CONFIG` 整包（值里的双引号需要转义，纯 HTML 片段写法更直观，建议单独建两个变量）。

### 图标定制（根页图标 / `NANOTION_LOGO_SVG`）

不用传文件、不用改仓库：**推荐直接在 Notion 里给根页设置 page icon（页面图标，例如一棵蓝色椰子树）**，它会自动成为站点的 favicon 与页头默认品牌图；想单独覆盖某一处时再用环境变量。

**三条优先级链**：

1. **favicon（浏览器标签页图标）**：Notion 根页图标 → `faviconSvg`（`NANOTION_FAVICON_SVG`）→ 旧 `NANOTION_ICON_SVG` → 旧 `NANOTION_FAVICON` URL → 内置 `/favicon.svg`。
2. **logo（页头品牌图）**：`logoSvg`（`NANOTION_LOGO_SVG`，填了就用它）→ Notion 根页图标 → 旧 `NANOTION_ICON_SVG` → 内置 `/favicon.svg`。
3. **根页图标（Notion page icon）怎么解析**：Notion 内置图标（值形如 `/icons/xxx.svg`）自动拼成 `https://www.notion.so/icons/xxx.svg`；emoji 图标自动包成 SVG data URI；外部 `https://` 图标直接使用。设置方法：打开根页 → 点标题上方的图标 → 选 emoji 或上传图片即可，改动按 ISR 自动生效、不需要重新部署。

因此 `faviconSvg` **已不再由后台维护**（后台 11 个字段里没有它），优先在 Notion 里给根页设图标；旧变量 `NANOTION_FAVICON_SVG`、`NANOTION_ICON_SVG`、`NANOTION_FAVICON`、`NANOTION_AVATAR` 仅作回落兼容（根页无图标时才读取），已不再展示于管理后台。

要覆盖 logo，或根页暂时没设图标时兜底：

1. Vercel → Settings → Environment Variables → 添加 `NANOTION_LOGO_SVG` 和/或 `NANOTION_FAVICON_SVG`；
2. Value 框整段粘贴，例如一个圆底小写字母 n：

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="15" fill="#191919"/>
  <path d="M18 48V30a15.5 15.5 0 0 1 31 0v18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
  <circle cx="49" cy="44" r="3.5" fill="#191919" stroke="#fff" stroke-width="2.5"/>
</svg>
```

3. Redeploy。`logoSvg` 成为**页头品牌图标**（不填则跟随根页图标）；`faviconSvg` 只在根页无图标时成为 favicon。

说明：

- 只配一个字段时，另一处按上面的优先级链自动回落。
- nanotion 内置默认图标就是上面这种几何小写 n（`public/favicon.svg`）：根页没设图标、也没配任何图标变量时全站使用它。
- 值必须是单一 `<svg>` 片段；nanotion 会做安全清洗，含脚本/事件处理器/外部引用的输入会被拒绝并回落到默认图标（构建日志给出提示）。
- 必须是**完整的单根 `<svg …>…</svg>`**——要有根开始标签和 `</svg>` 闭合；只贴 `<path>` / `<rect>` 这类子元素片段会被安全校验拒绝，回落到默认图标。
- 建议 SVG 带 `viewBox`，浏览器才能正确缩放；方形画布在 favicon 下观感最好。

### 条款与隐私（`NANOTION_TERMS` / `NANOTION_PRIVACY`）

每个站点都可能要挂用户协议和隐私条款。nanotion 的处理符合"定制走 Vercel、默认走 git"的分工：

- **仓库内置默认文本**（按 `language` 取的占位条款，`lib/legal-defaults.js`，支持 zh / en / fr / de），fork 之后什么都不填，`/terms` 与 `/privacy` 就已可访问；
- 在 Vercel 添加 `NANOTION_TERMS` / `NANOTION_PRIVACY`，值就是**条款正文（Markdown）**，整段粘贴即可覆盖默认文本；
- 页脚署名行自动带上「条款 · 隐私」两个入口，默认页脚和自定义 `NANOTION_FOOTER_HTML` 都有；
- 支持的 Markdown 语法：`#`～`###` 标题、`-` 列表、段落、`**粗体**`、`` `行内代码` ``、`[文字](链接)`；渲染经过白名单处理，不会执行 HTML。
- 条款文本是否适用请结合你的实际情况咨询专业人士，内置默认文本仅供参考。

**整包写法（推荐）**：一条 `NANOTION_CONFIG` 装下全部设置，Vercel 控制台里直接粘贴：

```jsonc
{
  "notionPageId": "粘贴你的 notion.site 链接",
  "description": "记录设计与代码",
  "revalidate": 300,
  "footer": { "text": "", "links": [] }
}
```

> `posts` / `pages` / `nav` 已不再生效（不再参与路由与首页文章列表），大 JSON 里写了也不会被读取。

> 环境变量名也可以用 `SITE_` 前缀的别名（如 `SITE_TITLE`），以及 `NANOTION_NOTION_PAGE_ID`。
>
> **Vercel 容量提示**：单个变量值上限 64 KB（同时是整个项目所有变量的总量上限）。个人站配置远够用；配置特别大时可拆成多条单字段变量。

### 站点结构：根页标题 + 一级子页面即站点子页面

站点结构（标题、页面、导航）全部在 Notion 里维护，nanotion 与后台都不再存这些数据：

- **站点标题 = 根页标题**：自动取 Notion 根页面（`NOTION_PAGE_ID` 对应的那个页面）的标题。只有根页取不到（拉取失败或标题为空）时才回落旧的 `NANOTION_TITLE`（别名 `SITE_TITLE`），再没有则用 `nanotion`。后台的 `title`（站点标题）字段已删除。
- **根页正文不展示**：新结构下根页面的正文不再作为首页内容展示。
- **根页面的一级子页面就是站点的子页面**：子页面标题写成 `uri:标题`——半角冒号 `:` 与全角冒号 `：` 均可。冒号前的英文是路由 `uri`，冒号后是页面标题（也作导航标题，为空时用 `uri`）。例：标题 `index:首页` 的子页 = 路由 `/index`、导航叫「首页」；`members：成员地区` = `/members`、导航叫「成员地区」。
- **uri 规则**：小写字母 / 数字 / 连字符 / 下划线，首字符为字母或数字，最长 64 字符。保留路由名不能作 uri：`terms`、`privacy`、`admin`、`api`、`_next`、`favicon.ico`、`favicon.svg`、`robots.txt`、`sitemap.xml`。
- **只解析排序前 20 个一级子页面**，超出的忽略；标题不符合 `uri:标题` 格式的子页面被忽略；`uri` 重复时只取靠前的。
- **默认首页 `/`** = **第一个合规一级子页面**的正文；该页同时也可通过 `/<uri>` 访问。
- **顶部导航自动生成**：由全部合规一级子页面生成（label = 冒号后的标题，href = `/` + uri），不需要 `NANOTION_NAV`（后台的 `nav` 字段已删除）。
- **子页面正文解析渲染完全未变**：各子页面正文的内容解析与渲染和以前一样，只是路由入口从配置改成了子页面标题。
- **没有旧模式退路，直接报错**：根页拉取失败，或根页下没有任何合规一级子页面时，站点直接报错——首页显示提示，教用户按 `uri:标题` 建一级子页面，**不会回退旧结构**（根页正文不再当首页）。旧的 `NANOTION_NAV`、`pages`、`posts`（以及 `NANOTION_CONFIG` 里的页面/文章路由配置）已不再生效，首页也不再展示旧文章列表。

**怎么维护**：改站点标题 = 改根页标题；加页面 = 在根页下新建子页面并按 `uri:标题` 命名；调导航 = 调整这些子页面的顺序与标题。全部在 Notion 里完成，后台与环境变量不再存这些数据，改动按 ISR 自动生效，不需要 git push。

### 多页面与路由

> 下文的自动发现路由与 `posts` / `pages` / `nav` 索引是**旧结构，已不再生效**（根页下没有合规一级子页面时站点直接报错，不回退）；现行站点结构见上一节[站点结构](#站点结构根页标题--一级子页面即站点子页面)。

一个 Notion 页面 = 网站的一个页面，页面之间用**子页面**组织，全都不占额外 block（子页面本身只算 1 个 block）：

```
根页面（NOTION_PAGE_ID，旧结构示意）
├── 文章 A        →  /文章A 标题slug      ← 自动发现，无需配置
├── 文章 B        →  /文章B标题slug
│   └── 深层页 C  →  /深层页C标题slug     ← 二级以下同样可达
└── 关于我        →  /关于我
```

- **自动发现**：根页面下标题合规（`uri:标题`）的一级子页面自动生成路由；部署后你在 Notion 里新建子页面，**首次被访问时自动上线**，不 push、不重新部署，标题不合规的子页面会被忽略。
- **正文里的页面链接**：在 Notion 正文中用 `[[页面名]]` mention 或粘贴页面链接，nanotion 会渲染成站内链接（占位符"‣"不会出现，锚文本自动替换为页面标题）。指向数据库的 mention 显示为提示文字——nanotion 不渲染数据库视图。
- **任意层级**：子页面里再嵌子页面也能正常跳转——nanotion 渲染每个页面时会顺手登记它的下级页面，站内链接不会把你踢回 notion.so。深层页面的标题短地址在冷启动实例上会逐层查找解析（有访问次数预算，不会失控）。
- **地址 / 标签 / 摘要**：`posts` / `pages` 索引**已不再生效**——地址由子页面标题 `uri:标题` 决定，首页也不再展示旧文章列表。
- **结构建议（省块视角）**：Notion 免费版的 1000 块限制按页面独立计——每个子页面都有自己的额度，所以多页面反而**分散**压力。理想形态是"薄首页 + 每篇文章一个子页面"：首页只放目录性文字和子页面链接（几十个 block），内容都长在各自子页面里。
- 标题重名时后来者自动退回页面 ID 地址；改标题会改变 slug，旧地址仍可用（页面 ID 形态）。
- 导航栏：只由根页一级子页面自动生成，`NANOTION_NAV` 不再生效；想完全自定义可用 `NANOTION_HEADER_HTML`。

### 本地开发

配置只从环境变量读取，本地开发同样如此——不建任何配置文件：

```bash
npm install
NOTION_PAGE_ID=你的notion链接 npm run dev   # http://localhost:3000
```

变量较多时写进项目根目录的 `.env.local`（Next.js 自动加载，且已被 gitignore，不会被提交）：

```bash
NOTION_PAGE_ID=https://你的名字.notion.site/xxx-43d3d38642c980ff858bcf172d319a89
```

### 在线管理后台（管理员登录）

- **入口**：任意页面页脚点 `Powered by nanotion` → 弹出管理员登录模态框 → 用管理员邮箱与密码登录后进入 `/admin` 后台；后台页面可看当前设置、按分组修改、保存、退出登录。
- **管理员账号**（环境变量配置）：
  - `NANOTION_ADMIN_EMAIL`：必须是 QQ 邮箱或 Gmail 的完整形式——QQ 为 5–12 位纯数字加 `@qq.com`，或 `@gmail.com` 的 Gmail 地址；其他邮箱域名不接受。
  - `NANOTION_ADMIN_PASSWORD`：明文，在初始化的环境变量里自填，以后直接改这个变量即可；不提供忘记密码功能。
- **后台保存的实质动作**：通过 Vercel REST API 把字段写成对应的单字段环境变量（用同一个 Vercel 项目），随后自动触发一次 production 重新部署，约 1–2 分钟后生效（旧部署仍然读旧值）。因此还需要在环境变量里配置：
  - `VERCEL_TOKEN`：**必填**，Vercel 账号 Settings → Tokens 创建的访问令牌。
  - `VERCEL_PROJECT_ID`：**无需填写，自动识别**——Vercel 部署时会自动注入项目 ID（`prj_` 开头）与项目名，任一非空即定位到项目。
  - `NANOTION_VERCEL_PROJECT_ID`：可选，仅在本地调试、项目未开启「自动暴露系统环境变量」或要指定另一个项目时才手动添加，值可为项目 ID 或项目名（覆盖自动识别）。
  - `VERCEL_TEAM_ID`：可选，团队项目才需要。
  - 没配 `VERCEL_TOKEN` 时，后台仍可登录但保存会报错并把原因写在页面上。
- **后台可改的 11 个字段**（后台里 `theme` 的显示名为「Theme / 日间夜间模式」，仍是 `light`/`dark`/`system`；「Color Scheme / 色系主题」取值 `blue`/`green`/`purple`/`orange`）：

  | 字段 | 环境变量 |
  | --- | --- |
  | `language` | `NANOTION_LANGUAGE` |
  | `theme` | `NANOTION_THEME` |
  | `colorScheme` | `NANOTION_COLOR_SCHEME` |
  | `description` | `NANOTION_DESCRIPTION` |
  | `notionPageId` | `NOTION_PAGE_ID` |
  | `logoSvg` | `NANOTION_LOGO_SVG` |
  | `footer` | `NANOTION_FOOTER` |
  | `headerHtml` | `NANOTION_HEADER_HTML` |
  | `footerHtml` | `NANOTION_FOOTER_HTML` |
  | `terms` | `NANOTION_TERMS` |
  | `privacy` | `NANOTION_PRIVACY` |

  注：`title`（站点标题）、`nav`（顶部导航）与 `faviconSvg`（站点图标）三行已删除——站点标题改取 Notion 根页标题，导航由根页一级子页面自动生成，站点图标默认取 Notion 根页图标，分别见[站点结构](#站点结构根页标题--一级子页面即站点子页面)与下文「图标定制」。`footer` 在后台里填 JSON；字段写成单字段环境变量后会覆盖 `NANOTION_CONFIG` 大 JSON 里的同名字段（配置源码里单字段变量优先于大 JSON）。
- **界面分四个 tab**：外观（Language / Theme / Color Scheme）、基础（description / notionPageId / logoSvg）、导航与页脚（footer / headerHtml / footerHtml）、法务（terms / privacy）。保存按钮全局只有一个、**只提交有改动的字段**，存在未保存修改的 tab 会做标记。
- **后台界面语言跟随站点 `language`**（`zh` / `en` / `fr` / `de`）：页面标题、tab 名、字段名、选项名、提示与错误文案全部随语言切换，未配置登录时也随语言。
- **安全与限制**：登录态是 8 小时有效的 HttpOnly 签名 cookie；在 Vercel 改密码后旧登录态自动失效；登录失败限流为每个 IP（实例内）10 分钟内 5 次，超了回 429；邮箱格式与密码不符统一回「邮箱或密码不正确」，不区分是哪一个错；不提供忘记密码；后台页面与 API 响应均不缓存。
- **快速配置表**：

  | 环境变量名 | 是否必填 | 作用 |
  | --- | --- | --- |
  | `NANOTION_ADMIN_EMAIL` | 必填 | 管理员登录邮箱（后台入口登录用） |
  | `NANOTION_ADMIN_PASSWORD` | 必填 | 管理员登录密码（后台入口登录用） |
  | `VERCEL_TOKEN` | 必填（保存需要） | 后台写 Vercel 配置的访问令牌；不配则只能登录不能保存 |
  | `VERCEL_PROJECT_ID` | 无需填写（自动识别） | 定位要写的 Vercel 项目；Vercel 自动注入项目 ID 与名称 |
  | `NANOTION_VERCEL_PROJECT_ID` | 可选 | 手动指定项目 ID 或项目名（覆盖自动识别，本地调试或未开启系统变量时用） |
  | `VERCEL_TEAM_ID` | 可选 | 团队项目才需要 |

## 设计取舍

- **构建时渲染 + 按需兜底**：用 Next.js `getStaticProps` 把 Notion block 直接渲染成纯 HTML。构建时已知的页面是纯静态；构建后 Notion 里新增的子页面首次访问时按需渲染一次并缓存（`fallback: blocking`），此后不再回源。新文章上线因此不需要重新部署。
- **零 token 门槛**：走 Notion 公开页通道读取，不需要注册官方 integration、不需要配置密钥。
- **不支持 Notion 数据库视图**：数据库视图（gallery/table/board）会大量占用 block，与"省块"目标冲突，nanotion 刻意不渲染它——把内容组织成普通页面和子页面即可。
- **富文本支持**：标题、正文、列表、待办、代码块、引用、折叠、分栏、表格、图片、视频、音频、书签、链接、颜色/加粗/斜体/删除线等常用块。

## 局限

- 依赖 Notion 公开页的非官方读取通道，Notion 若调整接口可能影响抓取（构建会优雅降级并提示）。
- 图片等媒体走 Notion 服务器签名链接，免费版可能有速率/带宽限制；如需更稳的图床，建议正文里改用外链图片 URL。
- 环境变量修改后必须重新部署才会生效（Vercel 机制），这是"配置不进仓库"的代价——但整个过程仍在浏览器里完成，不需要 git。

## License

MIT
