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

  const root = await discoverSite(config.rootPageId, config.maxCrawlPages);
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
          并检查 <code>site/config.json</code> 或环境变量 <code>NOTION_PAGE_ID</code> 里的页面链接是否正确。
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
          <strong>Share → 开放到网络</strong>，复制页面链接。
        </li>
        <li>
          在 Vercel 项目的 <strong>Settings → Environment Variables</strong> 里加一条{" "}
          <code>NOTION_PAGE_ID</code>，值就是上一步的链接（站点名称、文章索引等整份设置也可以塞进一条{" "}
          <code>NANOTION_CONFIG</code>），然后重新部署。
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
