import React from 'react';
import { Lightbulb } from 'lucide-react';
import { headingIds } from '@/lib/article-utils';
import './article-prose.css';

type Block =
  | { t: 'h'; level: 2 | 3; text: string }
  | { t: 'p'; text: string }
  | { t: 'list'; ordered: boolean; items: string[] }
  | { t: 'quote'; text: string }
  | { t: 'tip'; text: string }
  | { t: 'img'; alt: string; src: string }
  | { t: 'hr' }
  | { t: 'code'; text: string };

const SAFE_URL = /^(https?:\/\/|\/|#|mailto:|tel:)/i;

function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) { i++; continue; }

    if (trimmed.startsWith('```')) {
      const buf: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith('```')) buf.push(lines[i++]);
      i++;
      blocks.push({ t: 'code', text: buf.join('\n') });
      continue;
    }

    const h = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (h) {
      blocks.push({ t: 'h', level: h[1].length === 3 ? 3 : 2, text: h[2].replace(/[*`]/g, '') });
      i++;
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) { blocks.push({ t: 'hr' }); i++; continue; }

    const img = /^!\[([^\]]*)\]\(([^)\s]+)\)$/.exec(trimmed);
    if (img) { blocks.push({ t: 'img', alt: img[1], src: img[2] }); i++; continue; }

    if (trimmed.startsWith('!>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('!>')) buf.push(lines[i++].trim().replace(/^!>\s?/, ''));
      blocks.push({ t: 'tip', text: buf.join(' ') });
      continue;
    }

    if (trimmed.startsWith('>')) {
      const buf: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) buf.push(lines[i++].trim().replace(/^>\s?/, ''));
      blocks.push({ t: 'quote', text: buf.join(' ') });
      continue;
    }

    if (/^[-*]\s+/.test(trimmed) || /^\d+[.)]\s+/.test(trimmed)) {
      const ordered = /^\d+[.)]\s+/.test(trimmed);
      const re = ordered ? /^\d+[.)]\s+/ : /^[-*]\s+/;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i].trim())) items.push(lines[i++].trim().replace(re, ''));
      blocks.push({ t: 'list', ordered, items });
      continue;
    }

    const buf: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,3}\s|>|!>|```|[-*]\s|\d+[.)]\s|-{3,}$|!\[)/.test(lines[i].trim())
    ) buf.push(lines[i++].trim());
    if (buf.length) blocks.push({ t: 'p', text: buf.join(' ') });
    else i++;
  }
  return blocks;
}

const INLINE = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\([^)\s]+\))/g;

function renderInline(text: string, keyPrefix = 'i'): React.ReactNode[] {
  return text.split(INLINE).filter(Boolean).map((part, idx) => {
    const key = `${keyPrefix}-${idx}`;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={key}>{renderInline(part.slice(2, -2), key)}</strong>;
    }
    if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return <em key={key}>{renderInline(part.slice(1, -1), key)}</em>;
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = link[2];
      if (!SAFE_URL.test(href)) return <React.Fragment key={key}>{link[1]}</React.Fragment>;
      const external = /^https?:\/\//i.test(href);
      return (
        <a key={key} href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
          {link[1]}
        </a>
      );
    }
    return <React.Fragment key={key}>{part}</React.Fragment>;
  });
}

/** يعرض محتوى المقال بأمان (بدون dangerouslySetInnerHTML) */
export function ArticleBody({ content }: { content: string }) {
  const blocks = parseBlocks(content);
  const ids = headingIds(blocks.filter((b): b is Extract<Block, { t: 'h' }> => b.t === 'h'));
  let h = 0;

  return (
    <div className="article-prose">
      {blocks.map((b, idx) => {
        switch (b.t) {
          case 'h': {
            const id = ids[h++];
            return b.level === 2 ? (
              <h2 key={idx} id={id}>{renderInline(b.text)}</h2>
            ) : (
              <h3 key={idx} id={id}>{renderInline(b.text)}</h3>
            );
          }
          case 'p':
            return <p key={idx}>{renderInline(b.text)}</p>;
          case 'list': {
            const Tag = b.ordered ? 'ol' : 'ul';
            return (
              <Tag key={idx}>
                {b.items.map((it, j) => <li key={j}>{renderInline(it)}</li>)}
              </Tag>
            );
          }
          case 'quote':
            return <blockquote key={idx}>{renderInline(b.text)}</blockquote>;
          case 'tip':
            return (
              <div key={idx} className="art-tip">
                <Lightbulb size={20} />
                <div>{renderInline(b.text)}</div>
              </div>
            );
          case 'img':
            return SAFE_URL.test(b.src) ? (
              <figure key={idx}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.src} alt={b.alt} loading="lazy" />
                {b.alt && <figcaption>{b.alt}</figcaption>}
              </figure>
            ) : null;
          case 'hr':
            return <hr key={idx} />;
          case 'code':
            return <pre key={idx}><code>{b.text}</code></pre>;
        }
      })}
    </div>
  );
}
