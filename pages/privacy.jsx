import Head from "next/head";
import { config, siteView } from "../lib/config";
import { renderMarkdown } from "../lib/markdown";
import { DEFAULT_PRIVACY } from "../lib/legal-defaults";

/**
 * /privacy —— 隐私条款。
 * 正文优先取环境变量 NANOTION_PRIVACY（Markdown），
 * 未配置时使用仓库内置默认文本（lib/legal-defaults.js）。
 */
export default function PrivacyPage({ content, site }) {
  return (
    <>
      <Head>
        <title>{`隐私条款 · ${site.title || "nanotion"}`}</title>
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
      content: config.privacy || DEFAULT_PRIVACY,
      site: siteView(),
    },
  };
}
