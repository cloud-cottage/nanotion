import Head from "next/head";
import { config, siteView } from "../lib/config";
import { renderMarkdown } from "../lib/markdown";
import { defaultPrivacy } from "../lib/legal-defaults";
import { uiStrings } from "../lib/i18n";

/**
 * /privacy —— 隐私条款。
 * 正文优先取环境变量 NANOTION_PRIVACY（Markdown），
 * 未配置时按站点语言使用仓库内置默认文本（lib/legal-defaults.js）。
 */
export default function PrivacyPage({ content, site, lang }) {
  const t = uiStrings(lang);
  return (
    <>
      <Head>
        <title>{`${t.privacyTitle} · ${site.title || "nanotion"}`}</title>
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
      content: config.privacy || defaultPrivacy(config.language),
      site: siteView(),
      lang: config.language,
    },
  };
}
