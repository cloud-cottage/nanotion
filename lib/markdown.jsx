/**
 * 极简 Markdown 渲染（条款/隐私文本专用，服务端与客户端共用）。
 *
 * 只支持条款类文本需要的语法：#/##/### 标题、- 无序列表、段落、
 * **粗体**、`行内代码`、[文字](链接)。不生成任何原始 HTML，
 * 链接协议白名单校验，避免把用户填的文本变成注入入口。
 */
import React from "react";

const SAFE_HREF = /^(https?:|mailto:|#|\/)/i;

function inline(text, keyBase) {
  const nodes = [];
  const re = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const key = `${keyBase}-i${i++}`;
    if (m[1] !== undefined) nodes.push(<strong key={key}>{m[1]}</strong>);
    else if (m[2] !== undefined) nodes.push(<code key={key}>{m[2]}</code>);
    else if (SAFE_HREF.test(m[4]))
      nodes.push(
        <a key={key} href={m[4]} target={/^https?:/i.test(m[4]) ? "_blank" : undefined} rel="noreferrer">
          {m[3]}
        </a>
      );
    else nodes.push(m[3]);
    last = m.index + m[0].length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes.length ? nodes : text;
}

/** markdown 文本 -> React 节点数组 */
export function renderMarkdown(src) {
  const lines = String(src || "").replace(/\r\n/g, "\n").split("\n");
  const out = [];
  let para = [];
  let list = [];

  const flushPara = () => {
    if (!para.length) return;
    const text = para.join(" ");
    out.push(<p key={`p${out.length}`}>{inline(text, `p${out.length}`)}</p>);
    para = [];
  };
  const flushList = () => {
    if (!list.length) return;
    out.push(
      <ul key={`ul${out.length}`}>
        {list.map((it, n) => (
          <li key={n}>{inline(it, `ul${out.length}-${n}`)}</li>
        ))}
      </ul>
    );
    list = [];
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushPara();
      flushList();
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      flushPara();
      flushList();
      const level = h[1].length;
      const Tag = `h${level}`;
      out.push(<Tag key={`h${out.length}`}>{inline(h[2], `h${out.length}`)}</Tag>);
      continue;
    }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) {
      flushPara();
      list.push(li[1]);
      continue;
    }
    flushList();
    para.push(line);
  }
  flushPara();
  flushList();
  return out;
}
