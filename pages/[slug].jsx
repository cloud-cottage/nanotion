import Link from "next/link";
import { uiStrings } from "../lib/i18n";

/**
 * 动态路由 /:slug，覆盖四类页面：
 *  1. 配置（Vercel 环境变量）声明的 posts（文章）
 *  2. 配置声明的 pages（独立页）
 *  3. Notion 根页面自动发现的一级子页面（标题 slug 与页面 ID 两种形态）
 *  4. 更深层级的子页面——不走预生成，由 fallback blocking 按需解析渲染，
 *     标题短地址冷启动时由 findPageBySlug 逐层查找兜底
 */
export async function getStaticPaths() {
  const { config } = await import("../lib/config");
  const { slugifyTitle } = await import("../lib/notion");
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

  const { discoverSite, getPageRecordMap, discovered, findPageBySlug, registerChildren } =
    await import("../lib/notion");
  const { renderPageHtml } = await import("../lib/render");

  const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);

  const post = config.posts.find((p) => p.slug === slug && !p.draft);
  const page = config.pages.find((p) => p.slug === slug);

  // 解析顺序：配置声明的 pageId > discovered 登记过的路由 > 路由名本身是 32 位页面 ID
  // > 逐层查找标题 slug（覆盖深层页面在冷启动实例上的短地址）
  let pageId = post?.pageId || page?.pageId || null;
  if (!pageId) {
    for (const [pid, d] of discovered) {
      if (d.slug === slug) {
        pageId = pid;
        break;
      }
    }
  }
  if (!pageId && /^[0-9a-f]{32}$/i.test(slug)) pageId = slug.toLowerCase();
  if (!pageId && root) {
    pageId = await findPageBySlug(config.rootPageId, slug, { spaceHost: config.spaceHost });
  }
  if (!pageId) return { notFound: true };

  if (!discovered.has(pageId)) {
    discovered.set(pageId, { slug, title: post?.title || page?.title || "" });
  }

  const recordMap = await getPageRecordMap(pageId, config.spaceHost);
  if (!recordMap || !recordMap.block[pageId]) {
    return { notFound: true };
  }

  // 登记本页的子页面：渲染时页面内的子页链接就能指向站内路由而不是外链
  registerChildren(recordMap, pageId);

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

export default function Doc({ html, docTitle, date, tags = [], summary, site }) {
  const t = uiStrings(site?.language || "zh");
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
        <Link href="/">{t.backHome}</Link>
      </footer>
    </article>
  );
}
