import "../styles/globals.css";
import Head from "next/head";
import Link from "next/link";

const REPO_URL = "https://github.com/cloud-cottage/nanotion";

/**
 * 页脚预留署名：默认页脚与自定义 footerHtml 都会自动追加
 * 前面自动带上条款/隐私链接（有页面路由时）。
 */
function PoweredBy() {
  return (
    <span className="powered-by">
      <Link href="/terms">条款</Link>
      {" · "}
      <Link href="/privacy">隐私</Link>
      {" · "}
      Powered by{" "}
      <a href={REPO_URL} target="_blank" rel="noreferrer">
        nanotion
      </a>
    </span>
  );
}

/**
 * 全站布局：页头（品牌 + 导航）、页脚。
 * 展示配置来自 pageProps.site（服务端 siteView() 下发），本组件不直接读取本地文件。
 */
export default function App({ Component, pageProps }) {
  const site = pageProps.site || {};
  const nav = site.nav || [];
  const title = pageProps.seoTitle || site.title || "nanotion";
  const desc = pageProps.seoDesc || site.description || "";

  return (
    <>
      <Head>
        <title>{title}</title>
        <meta name="description" content={desc} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href={site.iconHref || site.favicon || "/favicon.svg"} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={desc} />
      </Head>
      <div className="container">
        {site.headerHtml ? (
          <div className="site-header-custom" dangerouslySetInnerHTML={{ __html: site.headerHtml }} />
        ) : (
          <header className="site-header">
            <Link href="/" className="brand">
              <img src={site.avatar || site.iconHref || "/favicon.svg"} alt="" />
              <span>{site.title || "nanotion"}</span>
            </Link>
            {nav.length > 0 && (
              <nav className="site-nav">
                <ul>
                  {nav.map((n) => (
                    <li key={n.href}>
                      <Link href={n.href}>{n.label}</Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}
          </header>
        )}

        <main>
          <Component {...pageProps} />
        </main>

        {site.footerHtml ? (
          <footer className="site-footer site-footer-custom">
            <span dangerouslySetInnerHTML={{ __html: site.footerHtml }} />
            <PoweredBy />
          </footer>
        ) : (
          <footer className="site-footer">
            <span>
              {site.footer?.text || ""}
              {Array.isArray(site.footer?.links) && site.footer.links.length > 0 && (
                <>
                  {site.footer.text ? " " : ""}
                  {site.footer.links.map((l, i) => (
                    <span key={i}>
                      {(i > 0 || site.footer.text) && " · "}
                      <a href={l.href} target="_blank" rel="noreferrer">
                        {l.label}
                      </a>
                    </span>
                  ))}
                </>
              )}
            </span>
            <PoweredBy />
          </footer>
        )}
      </div>
    </>
  );
}
