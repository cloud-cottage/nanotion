import Link from "next/link";

/**
 * 首页。
 * - 未配置 site/config.json：显示引导页。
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
          二选一填写配置：
          <ul>
            <li>
              <strong>配置文件</strong>：把仓库里的 <code>site.example</code> 目录复制为 <code>site</code>，
              在 <code>site/config.json</code> 里粘贴上一步的链接到 <code>notionPageId</code>。
            </li>
            <li>
              <strong>环境变量</strong>（适合 Vercel，配置不进仓库）：只填一条{" "}
              <code>NOTION_PAGE_ID</code>，或把整份 JSON 塞进 <code>NANOTION_CONFIG</code>。
            </li>
          </ul>
        </li>
        <li>提交并推送到你自己的 fork 仓库，在 Vercel 导入该仓库，等待构建完成即可访问。</li>
      </ol>
      <p>
        Nanotion 专为免费版 Notion 设计：<strong>正文放 Notion，文章标题/标签/摘要/站点设置放在
        GitHub（配置文件或环境变量）</strong>，尽可能省下 1000 块的 block 额度。
      </p>
    </div>
  );
}
