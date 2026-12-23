import Link from "next/link";
import { uiStrings } from "../lib/i18n";

/**
 * 动态路由 /:slug，覆盖两类页面：
 *  1. Notion 根页面自动发现的一级子页面（标题 slug 与页面 ID 两种形态，构建时预生成）
 *  2. 更深层级的子页面——不走预生成，由 fallback blocking 按需解析渲染：
 *     discovered 登记过的路由 > 路由名本身是 32 位页面 ID >
 *     标题短地址冷启动时由 findPageBySlug 逐层查找兜底
 *
 * 旧的 config.posts / config.pages 配置路由已移除。
 */
export async function getStaticPaths() {
  const { config } = await import("../lib/config");
  const paths = new Map();

  if (config.rootPageId) {
    const { discoverSite } = await import("../lib/notion");
    const root = await discoverSite(config.rootPageId, config.maxCrawlPages, config.spaceHost);
    if (root && Array.isArray(root.children)) {
      // 预生成构建时已知的一级子页面（uri 与页面 ID 两种形态）；
      // 构建后 Notion 里新增的页面由 fallback blocking 按需渲染。
      for (const c of root.children) {
        if (c.uri) paths.set(c.uri, true);
        if (c.id) paths.set(c.id, true);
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
  const { config } = await import("../lib/config");
  const { resolveSite } = await import("../lib/site");
  const meta = await resolveSite();
  const site = meta.site;
  const slug = params.slug;

  // 站点本身不可用（未配置 / 拉取失败 / 无合规子页面）：首页会报错，子页不必渲染
  if (meta.mode !== "children") {
    return { notFound: true };
  }

  const { getPageRecordMap, discovered, findPageBySlug, registerChildren, undashed } =
    await import("../lib/notion");
  const { renderPageHtml } = await import("../lib/render");

  // children 模式：一级子页面按 uri 直接命中
  const child = meta.children.find((c) => c.uri === String(slug).toLowerCase());
  if (child) {
    const pageId = undashed(child.id);
    const childMap = await getPageRecordMap(child.id, config.spaceHost);
    if (!childMap || !childMap.block[pageId]) {
      return { notFound: true };
    }
    const { html } = renderPageHtml(childMap, pageId);
    return {
      props: {
        html,
        docTitle: child.label,
        date: "",
        tags: [],
        summary: "",
        site,
        seoTitle: `${child.label} · ${site.title}`,
        seoDesc: site.description,
      },
      revalidate: config.revalidate,
    };
  }

  // 未命中的 slug → 嵌套页兼容路径（只能在 children 模式下）
  // 解析顺序：discovered 登记过的路由 > 路由名本身是 32 位页面 ID
  // > 逐层查找标题 slug（覆盖深层页面在冷启动实例上的短地址）
  let pageId = null;
  for (const [pid, d] of discovered) {
    if (d.slug === slug) {
      pageId = pid;
      break;
    }
  }
  if (!pageId && /^[0-9a-f]{32}$/i.test(slug)) pageId = slug.toLowerCase();
  if (!pageId) {
    pageId = await findPageBySlug(config.rootPageId, slug, { spaceHost: config.spaceHost });
  }
  if (!pageId) return { notFound: true };

  if (!discovered.has(pageId)) {
    discovered.set(pageId, { slug, title: "" });
  }

  const recordMap = await getPageRecordMap(pageId, config.spaceHost);
  if (!recordMap || !recordMap.block[pageId]) {
    return { notFound: true };
  }

  // 登记本页的子页面：渲染时页面内的子页链接就能指向站内路由而不是外链
  registerChildren(recordMap, pageId);

  const { html, title } = renderPageHtml(recordMap, pageId);
  const docTitle = discovered.get(pageId)?.title || title || site.title;

  return {
    props: {
      html,
      docTitle,
      date: "",
      tags: [],
      summary: "",
      site,
      seoTitle: `${docTitle} · ${site.title}`,
      seoDesc: site.description,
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
