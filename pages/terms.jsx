import Head from "next/head";
import { config, siteView } from "../lib/config";
import { renderMarkdown } from "../lib/markdown";
import { DEFAULT_TERMS } from "../lib/legal-defaults";

/**
 * /terms —— 用户协议。
 * 正文优先取环境变量 NANOTION_TERMS（Markdown），
 * 未配置时使用仓库内置默认文本（lib/legal-defaults.js）。
 */
export default function TermsPage({ content, site }) {
  return (
    <>
      <Head>
        <title>{`用户协议 · ${site.title || "nanotion"}`}</title>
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
      content: config.terms || DEFAULT_TERMS,
      site: siteView(),
    },
  };
}
