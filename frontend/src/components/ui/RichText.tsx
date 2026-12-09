import { Fragment, type ReactNode } from 'react';
import './RichText.css';

/**
 * Жаңылыктын текстин кооздоп көрсөтөт (жөнөкөй белгилөө, HTML жок — XSS коркунучу жок):
 *   **калың**, *курсив*, [шилтеме](https://...), ачык шилтемелер,
 *   "## Аталыш", "- тизме", "1. номерленген тизме", "> цитата".
 * Ар бир сап — өзүнчө абзац (мурунку жаңылыктар да туура көрүнөт).
 */
const INLINE = /(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|\[[^\]]+\]\([^)\s]+\)|https?:\/\/[^\s<]+)/g;

function safeHref(url: string): string | null {
  return /^(https?:\/\/|mailto:|\/)/i.test(url) ? url : null;
}

function inline(text: string, key: string): ReactNode[] {
  return text.split(INLINE).map((part, i) => {
    const k = `${key}-${i}`;
    if (!part) return null;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={k}>{inline(part.slice(2, -2), k)}</strong>;
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) return <em key={k}>{part.slice(1, -1)}</em>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link) {
      const href = safeHref(link[2]);
      return href ? (
        <a key={k} href={href} target={href.startsWith('/') ? undefined : '_blank'} rel="noopener noreferrer">
          {link[1]}
        </a>
      ) : (
        part
      );
    }
    if (/^https?:\/\//.test(part)) {
      const trimmed = part.replace(/[.,;:!?)]+$/, '');
      const tail = part.slice(trimmed.length);
      return (
        <Fragment key={k}>
          <a href={trimmed} target="_blank" rel="noopener noreferrer">
            {trimmed}
          </a>
          {tail}
        </Fragment>
      );
    }
    return <Fragment key={k}>{part}</Fragment>;
  });
}

type Block =
  | { kind: 'p' | 'h2' | 'h3' | 'quote'; text: string }
  | { kind: 'ul' | 'ol'; items: string[] };

function parse(source: string): Block[] {
  const blocks: Block[] = [];
  for (const raw of source.replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) continue;
    const ul = /^\s*[-•*]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    const last = blocks[blocks.length - 1];
    if (ul) {
      if (last?.kind === 'ul') last.items.push(ul[1]);
      else blocks.push({ kind: 'ul', items: [ul[1]] });
    } else if (ol) {
      if (last?.kind === 'ol') last.items.push(ol[1]);
      else blocks.push({ kind: 'ol', items: [ol[1]] });
    } else if (line.startsWith('### ')) blocks.push({ kind: 'h3', text: line.slice(4) });
    else if (line.startsWith('## ')) blocks.push({ kind: 'h2', text: line.slice(3) });
    else if (line.startsWith('> ')) blocks.push({ kind: 'quote', text: line.slice(2) });
    else blocks.push({ kind: 'p', text: line });
  }
  return blocks;
}

export function RichText({ text, className = '' }: { text: string; className?: string }) {
  return (
    <div className={`rich-text ${className}`}>
      {parse(text).map((b, i) => {
        const k = String(i);
        switch (b.kind) {
          case 'h2':
            return <h2 key={k}>{inline(b.text, k)}</h2>;
          case 'h3':
            return <h3 key={k}>{inline(b.text, k)}</h3>;
          case 'quote':
            return <blockquote key={k}>{inline(b.text, k)}</blockquote>;
          case 'ul':
          case 'ol': {
            const List = b.kind;
            return (
              <List key={k}>
                {b.items.map((item, j) => (
                  <li key={j}>{inline(item, `${k}-${j}`)}</li>
                ))}
              </List>
            );
          }
          default:
            return <p key={k}>{inline(b.text, k)}</p>;
        }
      })}
    </div>
  );
}
