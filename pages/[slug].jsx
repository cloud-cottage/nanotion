import Link from "next/link";

/**
 * 动态路由 /:slug，覆盖三类页面：
 *  1. site/config.json 声明的 posts（文章）
 *  2. site/config.json 声明的 pages（独立页）
 *  3. Notion 根页面自动发现的一级子页面（路由名即页面 ID）
 */
export async function getStaticPaths() {
  const { config } = await import("../lib/config");
  const paths = new Map();

  for (const p of config.posts) {
    if (!p.draft) paths.set(p.slug, true);
  }
  for (const p of config.pages) paths.set(p.slug, true);

  if (config.rootPageId) {
    const { discoverSite } = await import("../lib/notion");
    const root = await discoverSite(config.rootPageId, config.maxCrawlPages);
    if (root) {
      for (const c of root.children) paths.set(c.id, true);
    }
  }

  return {
    paths: [...paths.keys()].map((slug) => ({ params: { slug } })),
    fallback: false, // 纯静态，运行时不再回源打 Notion
  };
}

export async function getStaticProps({ params }) {
  const { config, siteView } = await import("../lib/config");
  const site = siteView();
  const slug = params.slug;

  if (config.usingExample || !config.rootPageId) {
    return { notFound: true };
  }

  const { discoverSite, getPageRecordMap, discovered } = await import("../lib/notion");
  const { renderPageHtml } = await import("../lib/render");

  await discoverSite(config.rootPageId, config.maxCrawlPages);

  const post = config.posts.find((p) => p.slug === slug && !p.draft);
  const page = config.pages.find((p) => p.slug === slug);
  // 自动发现的子页面：路由名即页面 ID
  const pageId = post?.pageId || page?.pageId || slug;

  if (!discovered.has(pageId)) {
    discovered.set(pageId, { slug, title: post?.title || page?.title || "" });
  }

  const recordMap = await getPageRecordMap(pageId);
  if (!recordMap || !recordMap.block[pageId]) {
    return { notFound: true };
  }

  const { html, title } = renderPageHtml(recordMap, pageId);
  const docTitle = post?.title || page?.title || title || site.title;

  return {
    props: {
      html,
      docTitle,
      date: post?.date || page?.date || "",
      tags: post?.tags || page?.tags || [],
      summary: post?.summary || page?.summary || "",
      site,
      seoTitle: `${docTitle} · ${site.title}`,
      seoDesc: post?.summary || page?.summary || site.description,
    },
    revalidate: config.revalidate,
  };
}

export default function Doc({ html, docTitle, date, tags = [], summary }) {
  return (
    <article className="nb doc">
      <header className="doc-header">
        <h1>{docTitle}</h1>
        {(date || tags.length > 0) && (
          <div className="doc-meta">
            {date && <time>{date}</time>}
            {tags.map((t) => (
              <span key={t} className="post-tag">
                {t}
              </span>
            ))}
          </div>
        )}
        {summary && <p className="doc-summary">{summary}</p>}
      </header>
      <div dangerouslySetInnerHTML={{ __html: html || "<div></div>" }} />
      <footer className="doc-footer">
        <Link href="/">← 返回首页</Link>
      </footer>
    </article>
  );
}
