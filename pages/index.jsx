import Link from "next/link";

/**
 * 首页。
 * - 未配置（环境变量与 site/config.json 皆空）：显示引导页。
 * - 已配置：渲染 Notion 根页面正文；若配置了 posts 则附带文章列表。
 */
export async function getStaticProps() {
  const { config, siteView } = await import("../lib/config");
  const site = siteView();

  if (config.usingExample || !config.rootPageId) {
    return { revalidate: false, props: { unconfigured: true, site } };
  }

  const { discoverSite } = await import("../lib/notion");
  const { renderPageHtml } = await import("../lib/render");

  const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);
  if (!root) {
    return { revalidate: config.revalidate, props: { fetchError: true, site } };
  }

  const { html } = renderPageHtml(root.recordMap, config.rootPageId);

  const posts = config.posts
    .filter((p) => !p.draft)
    .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  return {
    revalidate: config.revalidate,
    props: {
      rootHtml: html,
      posts,
      showList: posts.length > 0,
      site,
    },
  };
}

export default function Home({ unconfigured, fetchError, rootHtml, posts = [], showList }) {
  if (unconfigured) return <SetupGuide />;
  if (fetchError) {
    return (
      <div className="setup">
        <h2>无法读取 Notion 页面</h2>
        <p>
          请确认你的 Notion 页面已通过 <strong>Share → 开放到网络（Share to web）</strong> 公开，
          并检查环境变量 <code>NOTION_PAGE_ID</code>（或本地 <code>site/config.json</code>）里的链接：
          整条分享链接、带横线 ID、裸 32 位 ID 均可，关键是末尾要有那串 32 位页面 ID。
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="nb home-root" dangerouslySetInnerHTML={{ __html: rootHtml || "<div></div>" }} />
      {showList && (
        <section className="posts">
          {posts.map((p) => (
            <PostCard key={p.slug} post={p} />
          ))}
        </section>
      )}
    </>
  );
}

function PostCard({ post }) {
  return (
    <Link href={`/${post.slug}`} className="post-card">
      <h3>{post.title}</h3>
      {post.summary && <p>{post.summary}</p>}
      {Array.isArray(post.tags) && post.tags.length > 0 && (
        <div className="post-tags">
          {post.tags.map((t) => (
            <span key={t} className="post-tag">
              {t}
            </span>
          ))}
        </div>
      )}
    </Link>
  );
}

function SetupGuide() {
  return (
    <div className="setup">
      <h2>👋 欢迎来到 Nanotion</h2>
      <p>这是一份未配置的示例站点。三步即可拥有你自己的 Notion 极简站：</p>
      <ol>
        <li>
          在 Notion 里新建一个页面（或直接用你现有的笔记首页），右上角{" "}
          <strong>Share → 开放到网络（Share to web）</strong>，再点 <strong>Copy link（复制链接）</strong>。
        </li>
        <li>
          在 Vercel 项目的 <strong>Settings → Environment Variables</strong> 里加一条{" "}
          <code>NOTION_PAGE_ID</code>，值就是上一步复制的链接（站点名称、文章索引等整份设置也可以塞进一条{" "}
          <code>NANOTION_CONFIG</code>），然后 Redeploy。
          <ul>
            <li>
              <code>NOTION_PAGE_ID</code> 支持四种写法，任选其一：整条分享链接{" "}
              <code>https://你的名字.notion.site/页面标题-6b7b70b4…15b01</code>、{" "}
              <code>app.notion.com</code> / <code>notion.so</code> 链接、带横线 ID{" "}
              <code>6b7b70b4-90a5-4755-911a-b872b1215b01</code>、或裸 32 位 ID{" "}
              <code>6b7b70b490a54755911ab872b1215b01</code>。
            </li>
            <li>
              起作用的是链接末尾那段 <strong>32 位十六进制字符串</strong>；标题前缀改了也不影响，直接粘贴整条链接最稳妥。
            </li>
            <li>
              没找到链接？任意 Notion 页面浏览器地址栏末尾的那串 ID 也可以用——但{" "}
              <strong>Share to web 必须开启</strong>，否则抓不到内容。
            </li>
          </ul>
        </li>
        <li>此后改内容只在 Notion 里改——新文章首次被访问时会自动上线，不用碰 GitHub。</li>
      </ol>
      <p>
        Nanotion 专为免费版 Notion 设计：<strong>正文放 Notion，站点设置放 Vercel 环境变量，
        GitHub 只存代码</strong>——Notion 的 1000 块额度、仓库的 push、平台的部署各省到最少。
      </p>
      <p>本地开发预览：复制 <code>site.example</code> 为 <code>site</code> 填好配置后{" "}
      <code>npm run dev</code>（<code>site/</code> 已被 gitignore，不会进仓库）。</p>
    </div>
  );
}
