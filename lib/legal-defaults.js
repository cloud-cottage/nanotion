/**
 * 用户协议与隐私条款的**默认文本**（仓库内置，四语言：zh / en / fr / de）。
 *
 * 站点定制化数据走环境变量：想替换成自己的内容，把正文（Markdown）填进
 *   NANOTION_TERMS   →  /terms
 *   NANOTION_PRIVACY →  /privacy
 * 环境变量存在时本文件的默认值不会生效。
 *
 * defaultTerms(lang) / defaultPrivacy(lang) 按语言返回对应默认正文，
 * 未知语言回落中文；DEFAULT_TERMS / DEFAULT_PRIVACY 即中文原文（zh）。
 * 正文结构与中文原文一致（一级标题 + 各小节），指向 nanotion 仓库的链接
 * 统一用下方 REPO_URL 常量，并保留「不构成法律意见」类占位说明。
 *
 * 支持的最小 Markdown 语法：# / ## / ### 标题、- 无序列表、段落、
 * **粗体**、`行内代码`、[文字](链接)。
 */

/** nanotion 仓库地址（正文里所有指向仓库的链接都用它，不散落硬编码） */
const REPO_URL = "https://github.com/cloud-cottage/nanotion";

export const DEFAULT_TERMS = `# 用户协议

本页面由 [nanotion](${REPO_URL}) 驱动的站点提供，
以下内容为仓库内置的**默认占位条款**，不构成法律意见。请把正文换成你自己的
协议，或直接在 Vercel 环境变量中填入定制内容。

## 内容来源

本站展示的正文内容全部来自作者个人的 Notion 公开页面，作者对其真实性、
完整性与时效性自行负责。本站仅做只读呈现，不代表任何机构立场。

## 使用方式

- 你可以自由浏览、分享本站的公开链接。
- 未经作者书面许可，请勿批量抓取、镜像或用于商业用途。
- 请勿利用本站发布、传播违反法律法规的内容。

## 免责声明

本站按"现状"提供，不对可用性、准确性作任何明示或暗示的保证。因使用本站
内容而产生的任何直接或间接损失，作者与 nanotion 项目均不承担责任。

## 条款更新

作者可随时修订本协议，修订后的文本一经部署即生效。继续使用本站即视为接受修订。
`;

export const DEFAULT_PRIVACY = `# 隐私条款

以下为仓库内置的**默认占位条款**，不构成法律意见。请在 Vercel 环境变量中
填入符合你实际情况的隐私说明。

## 本站收集什么

- 本站是纯静态展示的极简站点，**不设置账号系统，不主动收集表单信息**。
- 本站自身不部署广告或第三方用户画像脚本。

## 日志与托管平台

- 站点部署在 Vercel 上，托管方会按常规记录访问日志（如 IP、User-Agent），
  用于安全与故障排查，具体策略遵循 Vercel 的隐私政策。
- 如果你自行接入了访问统计（如 Plausible、GA），请在本节补充说明其用途与退出方式。

## 内容托管方

- 正文内容托管于 Notion。当你访问本站时，内容已由部署时的服务端请求取回，
  浏览器不会直接连接 Notion；Notion 自身如何处理数据请参见其隐私政策。

## Cookie

- 本站不写入用于广告追踪的 Cookie。
- 若站点接入了自定义组件，可能因功能需要写入必要 Cookie，你可通过浏览器设置清除。

## 联系我们

如对个人信息处理有疑问，请通过站点页脚公布的联系方式与作者联系。
`;

const TERMS_EN = `# Terms of Use

This page is provided by a site powered by [nanotion](${REPO_URL}).
The text below is the **default placeholder terms** bundled with the repository
and does not constitute legal advice. Replace it with your own agreement, or
provide your own text through a Vercel environment variable.

## Content sources

All content shown on this site comes from the author's own public Notion pages;
the author alone is responsible for its accuracy, completeness and timeliness.
This site is strictly read-only and does not represent the position of any
organization.

## How to use

- You are free to browse this site and share its public links.
- Do not scrape, mirror, or use this site for commercial purposes without the
  author's written permission.
- Do not use this site to publish or distribute content that violates applicable
  laws or regulations.

## Disclaimer

This site is provided "as is", without any express or implied warranty of
availability or accuracy. Neither the author nor the nanotion project shall be
liable for any direct or indirect loss arising from the use of content on
this site.

## Updates to these terms

The author may revise this agreement at any time; the revised text takes effect
once deployed. Continued use of this site constitutes acceptance of the
revisions.
`;

const PRIVACY_EN = `# Privacy Policy

The text below is the **default placeholder policy** bundled with the repository
and does not constitute legal advice. Provide a privacy notice that matches your
own situation through a Vercel environment variable.

## What this site collects

- This is a minimal, purely static display site: **no account system, and no
  proactive collection of form data**.
- The site itself deploys no advertising or third-party profiling scripts.

## Logs and hosting provider

- The site is deployed on Vercel; the host routinely records access logs
  (such as IP and User-Agent) for security and troubleshooting, under Vercel's
  own privacy policy.
- If you have added your own analytics (such as Plausible or GA), describe its
  purpose and how to opt out in this section.

## Content host

- The content is hosted on Notion. When you visit this site, it has already been
  fetched by a server-side request at deploy time; your browser does not connect
  to Notion directly. For how Notion itself handles data, see its privacy policy.

## Cookies

- This site sets no advertising or tracking cookies.
- If custom components are added, strictly necessary cookies may be written for
  functionality; you can clear them through your browser settings.

## Contact us

If you have questions about how personal data is handled, contact the author
through the contact details published in the site footer.
`;

const TERMS_FR = `# Conditions d'utilisation

Cette page est fournie par un site propulsé par [nanotion](${REPO_URL}).
Le texte ci-dessous est la **proposition de conditions par défaut** livrée avec
le dépôt et ne constitue pas un avis juridique. Remplacez-le par votre propre
convention, ou fournissez votre texte via une variable d'environnement Vercel.

## Origine du contenu

Tout le contenu présenté sur ce site provient des pages Notion publiques de
l'auteur, qui en assure seul l'exactitude, la complétude et l'actualité.
Ce site est strictement en lecture seule et ne reflète la position d'aucune
organisation.

## Modalités d'utilisation

- Vous êtes libre de consulter ce site et de partager ses liens publics.
- Sans autorisation écrite de l'auteur, n'effectuez ni collecte massive, ni
  duplication (miroir), ni utilisation commerciale de ce site.
- N'utilisez pas ce site pour publier ou diffuser des contenus contraires à la
  législation applicable.

## Avertissement

Ce site est fourni « en l'état », sans aucune garantie expresse ou tacite de
disponibilité ou d'exactitude. Ni l'auteur ni le projet nanotion ne sauraient
être tenus responsables des pertes directes ou indirectes résultant de
l'utilisation du contenu de ce site.

## Mises à jour des conditions

L'auteur peut réviser la présente convention à tout moment ; le texte révisé
prend effet dès son déploiement. Le fait de continuer à utiliser ce site vaut
acceptation des révisions.
`;

const PRIVACY_FR = `# Politique de confidentialité

Le texte ci-dessous est la **politique par défaut** livrée avec le dépôt et ne
constitue pas un avis juridique. Renseignez via une variable d'environnement
Vercel une politique adaptée à votre situation réelle.

## Ce que ce site collecte

- Ce site est une vitrine minimaliste et entièrement statique : **pas de système
  de compte, aucune collecte proactive de données de formulaire**.
- Le site n'intègre ni publicité, ni script de profilage tiers.

## Journaux et hébergeur

- Le site est déployé sur Vercel ; l'hébergeur enregistre les journaux d'accès
  habituels (IP, User-Agent) pour la sécurité et le dépannage, selon la politique
  de confidentialité de Vercel.
- Si vous avez ajouté vos propres statistiques (Plausible, GA, etc.), indiquez
  dans cette section leur usage et la procédure de désabonnement.

## Hébergeur du contenu

- Le contenu est hébergé sur Notion. Lorsque vous visitez ce site, il a déjà été
  récupéré par une requête côté serveur au moment du déploiement ; votre
  navigateur ne se connecte pas directement à Notion. Pour la façon dont Notion
  traite les données, consultez sa politique de confidentialité.

## Cookies

- Ce site ne dépose aucun cookie de suivi publicitaire.
- Si le site intègre des composants personnalisés, des cookies strictement
  nécessaires au fonctionnement peuvent être écrits ; vous pouvez les effacer
  via les paramètres de votre navigateur.

## Nous contacter

Pour toute question relative au traitement des données personnelles, contactez
l'auteur via les coordonnées publiées en pied de page du site.
`;

const TERMS_DE = `# Nutzungsbedingungen

Diese Seite wird von einer mit [nanotion](${REPO_URL}) betriebenen Website
bereitgestellt. Der folgende Text ist die **Standard-Platzhalterfassung**, die
im Repository mitgeliefert wird, und stellt keine Rechtsberatung dar. Ersetzen
Sie ihn durch Ihre eigene Vereinbarung oder hinterlegen Sie Ihren Text in einer
Vercel-Umgebungsvariable.

## Inhaltsquellen

Sämtliche auf dieser Website gezeigten Inhalte stammen aus den öffentlichen
Notion-Seiten des Autors, der für deren Richtigkeit, Vollständigkeit und
Aktualität allein verantwortlich ist. Diese Website ist rein lesendar und
vertritt keine Position einer Organisation.

## Nutzung

- Sie dürfen diese Website frei besuchen und deren öffentliche Links weitergeben.
- Kein automatisiertes Sammeln, kein Spiegeln und keine gewerbliche Nutzung
  dieser Website ohne schriftliche Zustimmung des Autors.
- Nutzen Sie diese Website nicht, um rechtswidrige Inhalte zu veröffentlichen
  oder zu verbreiten.

## Haftungsausschluss

Die Website wird „wie besehen" bereitgestellt, ohne ausdrückliche oder
stillschweigende Gewährleistung für Verfügbarkeit oder Richtigkeit. Weder der
Autor noch das nanotion-Projekt haften für unmittelbare oder mittelbare Schäden
aus der Nutzung der Inhalte dieser Website.

## Aktualisierung der Bedingungen

Der Autor kann diese Vereinbarung jederzeit überarbeiten; der überarbeitete Text
tritt mit der Veröffentlichung in Kraft. Die fortgesetzte Nutzung dieser Website
gilt als Zustimmung.
`;

const PRIVACY_DE = `# Datenschutzerklärung

Der folgende Text ist die **Standard-Platzhaltererklärung**, die im Repository
mitgeliefert wird, und stellt keine Rechtsberatung dar. Hinterlegen Sie in einer
Vercel-Umgebungsvariable eine Erklärung, die zu Ihrer tatsächlichen Situation
passt.

## Was diese Website erhebt

- Diese Website ist eine minimalistische, rein statische Anzeige: **kein
  Kontosystem, keine aktive Erhebung von Formulardaten**.
- Die Website selbst betreibt keine Werbung und keine Skripte zur Erstellung
  Nutzerprofile durch Dritte.

## Protokolle und Hosting-Anbieter

- Die Website wird bei Vercel bereitgestellt; der Anbieter erhebt übliche
  Zugriffsprotokolle (z. B. IP, User-Agent) für Sicherheit und Fehlersuche,
  gemäß der Datenschutzerklärung von Vercel.
- Falls Sie eigene Zugriffsstatistiken eingebunden haben (Plausible, GA usw.),
  beschreiben Sie in diesem Abschnitt deren Zweck und die Möglichkeit, sich
  abzumelden.

## Inhaltsanbieter

- Die Inhalte werden auf Notion gehostet. Beim Aufruf dieser Website wurden sie
  bereits zum Zeitpunkt des Deployens serverseitig abgerufen; Ihr Browser
  verbindet sich nicht direkt mit Notion. Wie Notion selbst mit Daten umgeht,
  entnehmen Sie der Datenschutzerklärung von Notion.

## Cookies

- Diese Website setzt keine Cookies zu Werbezwecken oder zum Tracking.
- Wenn eigene Komponenten eingebunden sind, können aus funktionalen Gründen
  technisch notwendige Cookies geschrieben werden; Sie können sie über Ihre
  Browsereinstellungen löschen.

## Kontakt

Bei Fragen zur Verarbeitung personenbezogener Daten wenden Sie sich über die im
Seitenfuß der Website veröffentlichten Kontaktdaten an den Autor.
`;

const TERMS = { zh: DEFAULT_TERMS, en: TERMS_EN, fr: TERMS_FR, de: TERMS_DE };
const PRIVACY = { zh: DEFAULT_PRIVACY, en: PRIVACY_EN, fr: PRIVACY_FR, de: PRIVACY_DE };

/**
 * 指定语言的默认用户协议正文（Markdown）。
 * @param {string} lang 语言代码（zh / en / fr / de），未知语言回落中文。
 * @returns {string} Markdown 正文
 */
export function defaultTerms(lang) {
  return TERMS[lang] || TERMS.zh;
}

/**
 * 指定语言的默认隐私条款正文（Markdown）。
 * @param {string} lang 语言代码（zh / en / fr / de），未知语言回落中文。
 * @returns {string} Markdown 正文
 */
export function defaultPrivacy(lang) {
  return PRIVACY[lang] || PRIVACY.zh;
}
