/**
 * 极简 Notion block -> HTML 服务端渲染器。
 * 构建时执行，产物是纯静态 HTML，运行时零 JS（除 Next 基础水合）。
 */
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getTextContent } from "notion-utils";
import { internalHref } from "./config";
import { discovered } from "./notion";

const FG = {
  gray: "#909193",
  brown: "#BC684D",
  orange: "#AE7A51",
  yellow: "#9A7B28",
  green: "#448361",
  blue: "#4B74B5",
  purple: "#8B64B3",
  pink: "#B25D87",
  red: "#C5413C",
};
const BG = {
  gray: "#EBECED",
  brown: "#F5E9E4",
  orange: "#F8EADF",
  yellow: "#FAF1D8",
  green: "#DEEDE7",
  blue: "#E2ECFA",
  purple: "#EBE3F5",
  pink: "#F7E3EE",
  red: "#FBE5E3",
};

function colorStyle(color) {
  if (!color || color === "default") return undefined;
  if (color.endsWith("_background")) {
    const name = color.replace("_background", "");
    return { backgroundColor: BG[name] || "#f3f4f6", borderRadius: 3, padding: "0 2px" };
  }
  return { color: FG[color] };
}

function slugify(text) {
  return String(text || "")
    .toLowerCase()
    .replace(/[^\w\u4e00-\u9fff-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

function pageHref(pageId) {
  const inner = internalHref(pageId);
  if (inner) return inner;
  const d = discovered.get(pageId);
  if (d) return `/${d.slug}`;
  const h = String(pageId).replace(/-/g, "");
  const dashed = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  return `https://www.notion.so/${dashed}`;
}

/**
 * 结构性子页面（child_page / 目录条目）的链接。
 * Notion 分享一个页面即连带分享其全部后代，所以这类目标一定能站内渲染；
 * 冷启动尚未登记 slug 时用页面 ID 作路由，访问时再解析，绝不把访客踢去站外。
 */
function childHref(pageId) {
  const inner = internalHref(pageId);
  if (inner) return inner;
  const d = discovered.get(pageId);
  if (d) return `/${d.slug}`;
  return `/${String(pageId).replace(/-/g, "").toLowerCase()}`;
}

function blockSourceUrl(block, prop = "source") {
  const fromProps = block.properties?.[prop]?.[0]?.[0];
  if (fromProps) return decodeURIComponent(fromProps);
  const f = block.format || {};
  return (
    f.block_url ||
    f.display_source ||
    f.file_urls?.[0]?.[0] ||
    f.source ||
    null
  );
}

/**
 * 富文本格式归一。
 * 老协议段是 { text, annotations, href } 对象；
 * 新（2026）协议段是紧凑存储数组 ["文本", ["b"], ["i"], ["h","url"], ...]。
 * 渲染前统一转成对象形态。
 */
const DECOR_MAP = {
  b: "bold",
  i: "italic",
  u: "underline",
  s: "strikethrough",
  c: "code",
};

/**
 * 2026 新版富文本里，页面/数据库链接被编码为占位符加装饰符：
 *   [["‣",[["p","<pageId>","<spaceId>"]]]]  -> 指向子页面 / 数据库视图 / 链接页面的 mention
 * "‣" 本身是 Notion 的显示占位符，渲染时替换为真实标题与站内链接。
 * 老协议对象段 { type:"mention", mention:{ type:"page", page:{id} } } 同样处理。
 */
function resolveMention(seg, recordMap) {
  let kind = null, target = null;
  if (seg.type === "mention" && seg.mention) {
    kind = seg.mention.type;
    target = seg.mention.page?.id || seg.mention.database?.id || seg.mention.link_url?.url;
  } else if (seg.pageId) {
    kind = "page";
    target = seg.pageId;
  } else if (seg.databaseId) {
    kind = "database";
    target = seg.databaseId;
  } else if (seg.linkUrl) {
    kind = "link_url";
    target = seg.linkUrl;
  }
  if (!kind) return null;

  if (kind === "page" && target) {
    const id = String(target).replace(/-/g, "").toLowerCase();
    const title =
      discovered.get(id)?.title ||
      recordMap?.block?.[id]?.value?.properties?.title?.[0]?.[0] ||
      recordMap?.block?.[id]?.value?.properties?.title?.[0]?.text?.content ||
      "";
    return { kind, id, text: title || "页面", href: childHref(id) };
  }
  if (kind === "database" && target) {
    return { kind, id: String(target).replace(/-/g, "").toLowerCase(), text: "数据库", href: null };
  }
  if (kind === "link_url" && target) {
    return { kind, id: null, text: seg.text === "‣" ? target : seg.text, href: target };
  }
  return null;
}

export function normalizeRichText(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((seg) => {
      if (seg && typeof seg === "object" && !Array.isArray(seg)) return seg; // 已是对象
      if (typeof seg === "string") return { text: seg };
      if (!Array.isArray(seg)) return null;
      const [text, ...decorationGroups] = seg;
      if (typeof text !== "string") return null;
      const out = { text, annotations: {} };
      // 装饰符可能直接是 [flag,...]，也可能整体再包一层数组 [[flag,...],[flag,...]]
      const flags = [];
      for (const g of decorationGroups) {
        if (!Array.isArray(g)) continue;
        if (Array.isArray(g[0])) flags.push(...g);
        else flags.push(g);
      }
      for (const d of flags) {
        if (!Array.isArray(d) || typeof d[0] !== "string") continue;
        const flag = d[0];
        if (DECOR_MAP[flag]) out.annotations[DECOR_MAP[flag]] = true;
        else if (flag === "h" && d[1]) out.href = typeof d[1] === "string" ? d[1] : null;
        else if (flag === "e" && d[1]) {
          out.type = "equation";
          out.equation = { content: d[1] };
        } else if ((flag === "p" || flag === "d") && d[1] && /^[0-9a-f-]{32,36}$/i.test(d[1])) {
          if (flag === "p") out.pageId = d[1]; // 页面 mention
          else out.databaseId = d[1]; // 数据库 mention
        }
      }
      return out;
    })
    .filter(Boolean);
}

/** Notion 富文本数组 -> React 节点 */
export function renderRichText(rawList, keyPrefix = "rt", recordMap = null) {
  const list = normalizeRichText(rawList);
  if (list.length === 0) return null;
  const nodes = [];
  list.forEach((seg, i) => {
    const key = `${keyPrefix}-${i}`;
    if (seg.type === "equation") {
      nodes.push(
        <code key={key} className="nb-inline-eq">
          {seg.equation?.content || ""}
        </code>
      );
      return;
    }
    // 页面 / 数据库 mention（含 2026 版 "‣" 占位符）
    if (seg.type === "mention" || seg.pageId || seg.databaseId) {
      const m = resolveMention(seg, recordMap);
      if (m) {
        const label = m.kind === "page" ? m.text : m.kind === "database" ? "数据库视图" : m.text;
        nodes.push(
          m.href ? (
            <a key={key} href={m.href} className="nb-mention">
              {label}
            </a>
          ) : (
            <span key={key} className="nb-mention nb-mention-na" title="nanotion 不支持渲染 Notion 数据库">
              {label}
            </span>
          )
        );
        return;
      }
    }
    let raw = seg.text ?? "";
    if (raw === "‣") raw = ""; // 未能解析的占位符不显示
    const ann = seg.annotations || {};
    let node = raw.split("\n").map((line, j, arr) => (
      <React.Fragment key={j}>
        {line}
        {j < arr.length - 1 && <br />}
      </React.Fragment>
    ));
    const style = colorStyle(ann.color);
    if (ann.code) node = <code>{node}</code>;
    if (ann.underline) node = <u>{node}</u>;
    if (ann.strikethrough) node = <s>{node}</s>;
    if (ann.italic) node = <em>{node}</em>;
    if (ann.bold) node = <strong>{node}</strong>;
    if (style) node = <span style={style}>{node}</span>;
    if (seg.href) {
      const external = /^https?:\/\//.test(seg.href);
      node = (
        <a href={seg.href} rel="noreferrer" target={external ? "_blank" : undefined}>
          {node}
        </a>
      );
    } else if (style || ann.bold || ann.italic || ann.code) {
      node = <span>{node}</span>;
    }
    nodes.push(<React.Fragment key={key}>{node}</React.Fragment>);
  });
  return nodes;
}

function blockIcon(block, recordMap) {
  const f = block.format || {};
  const emoji = f.page_icon || f.icon || null;
  if (emoji && !/\.(png|jpe?g|gif|webp|svg)/i.test(emoji)) return emoji;
  const file = f.file_urls?.[0]?.[0] || f.file_url;
  if (file) return null; // v1 不渲染文件类图标
  return null;
}

function renderBlock(id, ctx) {
  const { recordMap, visited } = ctx;
  if (visited.has(id)) return null;
  visited.add(id);
  const block = recordMap.block[id]?.value;
  if (!block || !block.type) return null;
  const type = block.type;
  const children = block.children || [];
  const kids = () => renderBlocks(children, ctx);
  const title = renderRichText(block.properties?.title, id, recordMap);
  const caption = getTextContent(block.properties?.caption || []);

  switch (type) {
    case "page": // 嵌套 page 块：渲染其子内容
      return <React.Fragment key={id}>{kids()}</React.Fragment>;

    case "text": {
      const t = getTextContent(block.properties?.title || []);
      if (!t.trim() && children.length === 0) {
        return children.length ? <div key={id}>{kids()}</div> : <p key={id}>&nbsp;</p>;
      }
      return <p key={id}>{title}</p>;
    }

    case "heading_1":
    case "header":
    case "header_one":
      return (
        <h1 key={id} id={slugify(getTextContent(block.properties?.title || []))}>
          {title}
        </h1>
      );
    case "heading_2":
    case "sub_header":
      return (
        <h2 key={id} id={slugify(getTextContent(block.properties?.title || []))}>
          {title}
        </h2>
      );
    case "heading_3":
    case "sub_sub_header":
      return (
        <h3 key={id} id={slugify(getTextContent(block.properties?.title || []))}>
          {title}
        </h3>
      );

    case "bulleted_list":
      return (
        <ul key={id}>
          <li>{title}{children.length > 0 && renderBlocks(children, ctx)}</li>
        </ul>
      );
    case "numbered_list":
      return (
        <ol key={id}>
          <li>{title}{children.length > 0 && renderBlocks(children, ctx)}</li>
        </ol>
      );
    case "to_do": {
      const checked = block.properties?.checked?.[0]?.[0] === "Yes";
      return (
        <div key={id} className="nb-todo">
          <span className={`nb-checkbox${checked ? " checked" : ""}`} aria-hidden="true" />
          <span>{title}</span>
        </div>
      );
    }

    case "toggle":
      return (
        <details key={id} className="nb-toggle">
          <summary>{title}</summary>
          {kids()}
        </details>
      );

    case "quote":
      return <blockquote key={id}>{title}</blockquote>;

    case "callout": {
      const icon = blockIcon(block, recordMap);
      const style = colorStyle(block.format?.block_color);
      return (
        <div key={id} className="nb-callout" style={style}>
          {icon && <span className="nb-callout-icon">{icon}</span>}
          <div className="nb-callout-body">{title}{children.length > 0 && kids()}</div>
        </div>
      );
    }

    case "code": {
      const code = getTextContent(block.properties?.title || []);
      const lang =
        block.properties?.language?.[0]?.[0] || block.format?.language || "text";
      return (
        <pre key={id} className="nb-code" data-lang={lang}>
          <code>{code}</code>
        </pre>
      );
    }

    case "equation":
      return (
        <p key={id} className="nb-eq">
          <code>{getTextContent(block.properties?.title || [])}</code>
        </p>
      );

    case "divider":
    case "hr":
      return <hr key={id} />;

    case "image": {
      const url = blockSourceUrl(block, "source");
      if (!url) return null;
      const width = block.format?.block_width;
      return (
        <figure key={id} className="nb-figure">
          <img src={url} alt={caption} loading="lazy" style={width ? { maxWidth: width } : undefined} />
          {caption && <figcaption>{caption}</figcaption>}
        </figure>
      );
    }

    case "video": {
      const url = blockSourceUrl(block, "source");
      if (url && /\.(mp4|webm|ogg)(\?|$)/i.test(url)) {
        return (
          <video key={id} src={url} controls preload="metadata" style={{ width: "100%" }} />
        );
      }
      const link = block.format?.display_source || url;
      return link ? (
        <p key={id}>
          <a href={link} target="_blank" rel="noreferrer">▶ 视频：{link}</a>
        </p>
      ) : null;
    }

    case "audio": {
      const url = blockSourceUrl(block, "source");
      return url ? <audio key={id} src={url} controls style={{ width: "100%" }} /> : null;
    }

    case "file": {
      const url = blockSourceUrl(block, "source");
      if (!url) return null;
      return (
        <p key={id}>
          <a href={url} target="_blank" rel="noreferrer">📎 {caption || "附件"}</a>
        </p>
      );
    }

    case "pdf": {
      const url = blockSourceUrl(block, "source");
      return url ? (
        <object key={id} data={url} type="application/pdf" width="100%" height="600">
          <a href={url} target="_blank" rel="noreferrer">打开 PDF</a>
        </object>
      ) : null;
    }

    case "bookmark": {
      const link = getTextContent(block.properties?.link || []) || block.format?.link_url;
      if (!link) return null;
      const bTitle = getTextContent(block.properties?.title || []) || link;
      const thumb = block.format?.bookmark_thumbnail?.[0]?.[0];
      return (
        <a key={id} className="nb-bookmark" href={link} target="_blank" rel="noreferrer">
          <span className="nb-bookmark-main">
            <span className="nb-bookmark-title">{bTitle}</span>
            {caption && <span className="nb-bookmark-desc">{caption}</span>}
            <span className="nb-bookmark-url">{link}</span>
          </span>
          {thumb && <img src={thumb} alt="" loading="lazy" />}
        </a>
      );
    }

    case "link_preview": {
      const link = block.format?.display_source || getTextContent(block.properties?.title || []);
      return link ? (
        <p key={id}>
          <a href={link} target="_blank" rel="noreferrer">{link}</a>
        </p>
      ) : null;
    }

    case "embed": {
      const link = block.format?.display_source || block.format?.block_url;
      return link ? (
        <p key={id}>
          <a href={link} target="_blank" rel="noreferrer">🔗 {link}</a>
        </p>
      ) : null;
    }

    case "column_list": {
      const n = children.length || 1;
      return (
        <div key={id} className="nb-columns" style={{ "--nb-cols": n }}>
          {kids()}
        </div>
      );
    }
    case "column":
      return <div key={id} className="nb-column">{kids()}</div>;

    case "synced_block": {
      const srcId = block.synced_block?.source_block?.[1];
      if (children.length > 0) return <React.Fragment key={id}>{kids()}</React.Fragment>;
      if (srcId) return <React.Fragment key={id}>{renderBlock(srcId, ctx)}</React.Fragment>;
      return null;
    }

    case "child_page":
      return (
        <div key={id} className="nb-child">
          <a href={childHref(id)}>
            {block.format?.page_icon && <span className="nb-child-icon">{block.format.page_icon}</span>}
            {getTextContent(block.properties?.title || []) || "未命名"}
          </a>
        </div>
      );

    case "link_to_page": {
      const pid = block.format?.page_id;
      if (!pid) return null;
      const target = recordMap.block[pid]?.value;
      const t = target
        ? getTextContent(target.properties?.title || []) || "未命名页面"
        : "链接页面";
      return (
        <div key={id} className="nb-child">
          <a href={pageHref(pid)}>↳ {t}</a>
        </div>
      );
    }

    case "table_of_blocks": {
      // 目录：渲染为子页列表
      return (
        <div key={id} className="nb-toc">
          {kids()}
        </div>
      );
    }

    case "table": {
      const rows = children
        .map((rid) => recordMap.block[rid]?.value)
        .filter(Boolean);
      const fmt = block.format || {};
      const hasHeader = fmt.has_column_header || fmt.table_block_column_header;
      // 新版表格：单元格内容直接放在 table_row.properties（键为列 id）
      const colOrder = Array.isArray(fmt.table_block_column_order)
        ? fmt.table_block_column_order
        : null;
      const trs = rows.map((row, ri) => {
        let cells;
        if (row.children && row.children.length > 0) {
          cells = row.children
            .map((cid) => recordMap.block[cid]?.value)
            .filter(Boolean)
            .map((cell, ci) => {
              const cellCtx = { ...ctx, visited: new Set(ctx.visited) };
              const content = renderBlocks(cell.children || [], cellCtx);
              const inline = renderRichText(cell.properties?.title, `${id}-${ri}-${ci}`, recordMap);
              return { inline, content };
            });
        } else {
          const props = row.properties || {};
          const keys = colOrder || Object.keys(props);
          cells = keys
            .filter((k) => props[k] !== undefined)
            .map((k, ci) => ({
              inline: renderRichText(props[k], `${id}-${ri}-${ci}`, recordMap),
              content: null,
            }));
        }
        return (
          <tr key={ri}>
            {cells.map((c, ci) => {
              const Tag = hasHeader && ri === 0 ? "th" : "td";
              return (
                <Tag key={ci}>
                  {c.inline}
                  {c.content}
                </Tag>
              );
            })}
          </tr>
        );
      });
      return (
        <div key={id} className="nb-table-wrap">
          <table className="nb-table">{hasHeader ? <thead>{trs[0]}</thead> : null}<tbody>{hasHeader ? trs.slice(1) : trs}</tbody></table>
        </div>
      );
    }

    case "collection_view":
    case "collection_view_renderer":
    case "collection":
    case "child_database":
    case "new_form_input":
      return (
        <div key={id} className="nb-notice">
          此处是 Notion 数据库视图。nanotion 为节省免费版 block 额度，不支持渲染数据库——
          请把内容组织为普通页面或子页面。
        </div>
      );

    default:
      if (children.length > 0) return <div key={id}>{kids()}</div>;
      return null;
  }
}

export function renderBlocks(ids, ctx) {
  return ids.map((id) => renderBlock(id, ctx)).filter(Boolean);
}

/**
 * 把整页 recordMap 渲染为静态 HTML 字符串。
 * 仅在构建/getStaticProps 阶段执行，产物无运行时依赖。
 */
export function renderPageHtml(recordMap, pageId) {
  const page = recordMap.block[pageId]?.value;
  const ctx = { recordMap, visited: new Set([pageId]) };
  const content = renderBlocks(page?.children || [], ctx);
  const html = renderToStaticMarkup(
    <div className="nb">{content}</div>
  );
  return {
    html,
    title: getTextContent(page?.properties?.title || []),
    icon: page?.format?.page_icon || null,
  };
}
