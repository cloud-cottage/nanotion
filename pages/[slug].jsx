import Link from "next/link";

/** 标题 -> URL slug（与 lib/render.js 的锚点规则保持一致的简化版） */
function slugifyTitle(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fff-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * 动态路由 /:slug，覆盖三类页面：
 *  1. 配置（Vercel 环境变量或本地 site/config.json）声明的 posts（文章）
 *  2. 配置声明的 pages（独立页）
 *  3. Notion 根页面自动发现的一级子页面（路由名即页面 ID；
 *     构建后新增的子页面由 fallback blocking 按需渲染）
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
    const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);
    if (root) {
      // 预生成构建时已知的子页面（页面 ID 与标题两种形态）；
      // 构建后 Notion 里新增的页面由 fallback blocking 按需渲染。
      for (const c of root.children) {
        paths.set(c.id, true);
        const slug = slugifyTitle(c.title);
        if (slug) paths.set(slug, true);
      }
    }
  }

  return {
    paths: [...paths.keys()].map((slug) => ({ params: { slug } })),
    // blocking：构建后 Notion 里新增的子页面，首次访问时按需渲染并缓存，
    // 无需重新部署 —— 发新文章不用碰 GitHub。
    fallback: "blocking",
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

  const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);

  const post = config.posts.find((p) => p.slug === slug && !p.draft);
  const page = config.pages.find((p) => p.slug === slug);

  // 解析顺序：配置声明的 pageId > 路由名本身就是 32 位页面 ID > 标题 slug 反查子页面
  // （第三种让按需渲染的新文章拿到 /文章标题 这样的可读地址，而不必等重新部署）
  let pageId = post?.pageId || page?.pageId || null;
  if (!pageId) {
    if (/^[0-9a-f]{32}$/i.test(slug)) pageId = slug.toLowerCase();
    else if (root) {
      const hit = root.children.find((c) => slugifyTitle(c.title) === slug);
      if (hit) pageId = hit.id;
    }
  }
  if (!pageId) return { notFound: true };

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
