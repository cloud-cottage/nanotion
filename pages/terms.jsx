import Head from "next/head";
import { config, siteView } from "../lib/config";
import { renderMarkdown } from "../lib/markdown";
import { defaultTerms } from "../lib/legal-defaults";
import { uiStrings } from "../lib/i18n";

/**
 * /terms —— 用户协议。
 * 正文优先取环境变量 NANOTION_TERMS（Markdown），
 * 未配置时按站点语言使用仓库内置默认文本（lib/legal-defaults.js）。
 */
export default function TermsPage({ content, site, lang }) {
  const t = uiStrings(lang);
  return (
    <>
      <Head>
        <title>{`${t.termsTitle} · ${site.title || "nanotion"}`}</title>
      </Head>
      <article className="legal-page">
        {renderMarkdown(content)}
      </article>
    </>
  );
}

export async function getStaticProps() {
  return {
    props: {
      content: config.terms || defaultTerms(config.language),
      site: siteView(),
      lang: config.language,
    },
  };
}
