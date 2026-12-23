import { uiStrings } from "../lib/i18n";

/**
 * 首页。
 * - 未配置（环境变量为空）：显示引导页。
 * - 根页拉取失败（fetchfail）：显示错误页。
 * - 根页没有合规一级子页面（nochildren）：显示「缺少子页面」报错页，
 *   不再回退旧行为（旧 nav / 根页正文 / 文章列表都已移除）。
 * - children 模式：渲染第一个一级子页面的正文。
 */
export async function getStaticProps() {
  const { config } = await import("../lib/config");
  const { resolveSite } = await import("../lib/site");
  const meta = await resolveSite();

  if (config.usingExample || !config.rootPageId) {
    return { revalidate: false, props: { unconfigured: true, site: meta.site } };
  }

  // 根页面拉取失败：错误页（不崩、不重试循环）
  if (meta.mode === "fetchfail") {
    return { revalidate: config.revalidate, props: { fetchError: true, site: meta.site } };
  }

  // 根页下没有合规一级子页面：报错页（不回退旧行为）
  if (meta.mode === "nochildren") {
    return { revalidate: config.revalidate, props: { noChildren: true, site: meta.site } };
  }

  // children 模式：首页 = 第一个一级子页面的正文
  const { getPageRecordMap, undashed } = await import("../lib/notion");
  const { renderPageHtml } = await import("../lib/render");
  const pageId = undashed(meta.home.id);
  const childMap = await getPageRecordMap(meta.home.id, config.spaceHost);
  if (!childMap || !childMap.block[pageId]) {
    return { revalidate: config.revalidate, props: { fetchError: true, site: meta.site } };
  }
  const { html } = renderPageHtml(childMap, pageId);
  return { revalidate: config.revalidate, props: { rootHtml: html, site: meta.site } };
}

export default function Home({ unconfigured, fetchError, noChildren, rootHtml, site }) {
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
  if (noChildren) {
    return (
      <div className="setup">
        <h2>{t.noChildrenTitle}</h2>
        <p>{t.noChildrenBody}</p>
      </div>
    );
  }

  return <div className="nb home-root" dangerouslySetInnerHTML={{ __html: rootHtml || "<div></div>" }} />;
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
