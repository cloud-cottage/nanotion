# Nanotion

> Nano Notion —— 把 Notion 公开页变成极简个人站，**专为免费版 Notion 的 block 额度而生**。

受 [NotionNext](https://github.com/notionnext-org/NotionNext) 启发：Fork 本仓库 → 填上你的 Notion 地址 → 部署，就能看到自己的网站。
但 Nanotion 走的是另一条路线：**一切能不进 Notion 的东西，都不进 Notion**，把免费版宝贵的 1000 个 block 尽量留给正文本身。

## 为什么

Notion 免费版对单个页面的 block 数量有限制，内容一多就容易超量、被迫付费。常见的 Notion 建站方案会把文章标题、标签、分类、摘要、站点配置都塞进 Notion 数据库，这些都会消耗 block。

Nanotion 的思路是**职责分离**：

| 内容 | 存放位置 | 是否占 Notion block |
| --- | --- | --- |
| 文章正文 | Notion 页面 | ✅ 占（这是 Notion 该干的活） |
| 文章标题/日期/标签/摘要/封面 | `site/config.json`（GitHub） | ❌ 不占 |
| 站点名/图标/导航/页脚 | `site/config.json`（GitHub） | ❌ 不占 |

## 快速开始

1. **Fork** 本仓库到你的 GitHub 账号。
2. 在 Notion 里建一个页面（或用你现有的笔记首页），右上角 **Share → 开放到网络**，复制链接。
3. 填配置，**两种方式任选其一**（同时存在时按字段合并，环境变量优先）：

   **方式 A · 配置文件**（跟着仓库走，改完 push 即部署）

   把 `site.example/` 复制为 `site/`，编辑 `site/config.json`：

   ```jsonc
   {
     "notionPageId": "粘贴你的 notion.site 链接或页面 ID",
     "title": "潘 pia 的小站",
     "description": "记录设计与代码",
     "favicon": "/favicon.svg",
     "revalidate": 300,
     "posts": [
       { "slug": "hello", "pageId": "文章页的 Notion 链接", "title": "你好世界", "date": "2026-12-21", "tags": ["随笔"], "summary": "这是摘要，不占 Notion block" }
     ]
   }
   ```

   **方式 B · 环境变量**（配置不进仓库，上游更新零污染）

   最简只需一条：`NOTION_PAGE_ID = 你的 notion.site 链接`。其余字段想覆盖哪个就加哪个（见下表），或把整份 JSON 塞进 `NANOTION_CONFIG` 一条变量。本地开发写进 `.env.local`（已 gitignore），线上在 Vercel **Settings → Environment Variables** 填写后重新部署即可。

4. 提交推送，去 [Vercel](https://vercel.com) 导入这个仓库，等构建完成即可访问。

### 本地预览

```bash
npm install
cp -r site.example site   # 方式 A：然后编辑 site/config.json
npm run dev               # http://localhost:3000
```

## 配置详解

所有字段都可以写在 `site/config.json`（方式 A）或环境变量（方式 B）里。

| 字段 | 环境变量 | 说明 |
|---|---|---|
| `notionPageId` | `NOTION_PAGE_ID` | 站点根页面。支持 32 位 ID、带横线 ID、或整条 `notion.site`/`notion.so` 链接。根页面下的**一级子页面会自动被抓取并生成路由**。 |
| `title` | `NANOTION_TITLE` | 站点名称，来自 GitHub 侧，不碰 Notion。 |
| `description` | `NANOTION_DESCRIPTION` | SEO 描述。 |
| `favicon` / `avatar` | `NANOTION_FAVICON` / `NANOTION_AVATAR` | 站点图标与头像。 |
| `revalidate` | `NANOTION_REVALIDATE` | ISR 再验证秒数。改完 Notion 内容，最迟在此间隔后（或手动触发 Vercel 重新部署）生效。 |
| `maxCrawlPages` | `NANOTION_MAX_CRAWL_PAGES` | 自动发现子页面的数量上限。 |
| `posts[]` | `NANOTION_POSTS`（JSON 数组） | 文章索引。每篇只需在 Notion 放**一个纯正文页面**，标题/日期/标签/摘要都写在这里。`draft: true` 可临时隐藏。 |
| `pages[]` | `NANOTION_PAGES`（JSON 数组） | 独立页面（关于我、作品等），结构同 posts。 |
| `nav[]` / `footer` | `NANOTION_NAV` / `NANOTION_FOOTER`（JSON） | 自定义导航与页脚，不填则自动生成。 |

> 环境变量名也可以用 `SITE_` 前缀的别名（如 `SITE_TITLE`），以及 `NANOTION_NOTION_PAGE_ID`。
>
> **Vercel 容量提示**：单个变量值上限 64 KB（同时是整个项目所有变量的总量上限）。`NANOTION_CONFIG`
> 整包写法适合中小站点；文章索引特别大时建议改用方式 A 的配置文件，或拆分单字段变量。

## 设计取舍

- **构建时静态渲染**：用 Next.js `getStaticProps` 把 Notion block 直接渲染成纯 HTML，运行时不打 Notion，快且稳。
- **零 token 门槛**：走 Notion 公开页通道读取，不需要注册官方 integration、不需要配置密钥。
- **不支持 Notion 数据库视图**：数据库视图（gallery/table/board）会大量占用 block，与"省块"目标冲突，Nanotion 刻意不渲染它——把内容组织成普通页面和子页面即可。
- **富文本支持**：标题、正文、列表、待办、代码块、引用、折叠、分栏、表格、图片、视频、音频、书签、链接、颜色/加粗/斜体/删除线等常用块。

## 局限

- 依赖 Notion 公开页的非官方读取通道，Notion 若调整接口可能影响抓取（构建会优雅降级并提示）。
- 图片等媒体走 Notion 服务器签名链接，免费版可能有速率/带宽限制；如需更稳的图床，建议正文里改用外链图片 URL。

## License

MIT
