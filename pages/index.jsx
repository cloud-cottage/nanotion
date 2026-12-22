import Link from "next/link";
import { uiStrings } from "../lib/i18n";

/**
 * 首页。
 * - 未配置（环境变量为空）：显示引导页。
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

export default function Home({ unconfigured, fetchError, rootHtml, posts = [], showList, site }) {
  // 语言取自 siteView 的 site.language，缺省按中文处理
  const lang = (site && site.language) || "zh";
  const t = uiStrings(lang);

  if (unconfigured) return <SetupGuide lang={lang} />;
  if (fetchError) {
    return (
      <div className="setup">
        <h2>{t.errorTitle}</h2>
        <p>{t.errorBody}</p>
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

function SetupGuide({ lang }) {
  const t = uiStrings(lang);
  return (
    <div className="setup">
      <h2>{t.setupTitle}</h2>
      <p>{t.setupLead}</p>
      <ol>
        <li>{t.setupStep1}</li>
        <li>
          {t.setupStep2}
          <ul>
            {t.setupStep2Bullets.map((b, i) => (
              <li key={i}>{b}</li>
            ))}
          </ul>
        </li>
        <li>{t.setupStep3}</li>
      </ol>
      <p>{t.setupOutro}</p>
      <p>{t.setupLocal}</p>
    </div>
  );
}
