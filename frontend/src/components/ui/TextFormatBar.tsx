import { Bold, Heading2, Italic, Link2, List, ListOrdered, Quote, type LucideIcon } from 'lucide-react';
import type { RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import './TextFormatBar.css';

type Action = 'bold' | 'italic' | 'heading' | 'ul' | 'ol' | 'quote' | 'link';

const ACTIONS: Array<{ key: Action; icon: LucideIcon }> = [
  { key: 'bold', icon: Bold },
  { key: 'italic', icon: Italic },
  { key: 'heading', icon: Heading2 },
  { key: 'ul', icon: List },
  { key: 'ol', icon: ListOrdered },
  { key: 'quote', icon: Quote },
  { key: 'link', icon: Link2 },
];

/** Textarea'нын үстүндөгү форматтоо баскычтары (белгилөө синтаксисин кошот). */
export function TextFormatBar({ target, value, onChange }: { target: RefObject<HTMLTextAreaElement>; value: string; onChange: (v: string) => void }) {
  const { t } = useTranslation();

  const apply = (action: Action) => {
    const el = target.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end);
    let next = value;
    let cursorStart = start;
    let cursorEnd = end;

    const wrap = (left: string, right: string, placeholder: string) => {
      const inner = selected || placeholder;
      next = value.slice(0, start) + left + inner + right + value.slice(end);
      cursorStart = start + left.length;
      cursorEnd = cursorStart + inner.length;
    };
    const prefixLines = (make: (i: number) => string) => {
      const lineStart = value.lastIndexOf('\n', start - 1) + 1;
      const block = value.slice(lineStart, end) || '';
      const lines = block.split('\n').map((l, i) => make(i) + l.replace(/^(\s*[-•*]\s+|\s*\d+[.)]\s+|##\s+|>\s+)/, ''));
      const replaced = lines.join('\n');
      next = value.slice(0, lineStart) + replaced + value.slice(end);
      cursorStart = lineStart;
      cursorEnd = lineStart + replaced.length;
    };

    switch (action) {
      case 'bold':
        wrap('**', '**', t('format.boldText'));
        break;
      case 'italic':
        wrap('*', '*', t('format.italicText'));
        break;
      case 'link': {
        const url = window.prompt(t('format.linkPrompt'), 'https://');
        if (!url || !/^(https?:\/\/|mailto:|\/)/i.test(url)) return;
        wrap('[', `](${url.trim()})`, selected || t('format.linkText'));
        break;
      }
      case 'heading':
        prefixLines(() => '## ');
        break;
      case 'ul':
        prefixLines(() => '- ');
        break;
      case 'ol':
        prefixLines((i) => `${i + 1}. `);
        break;
      case 'quote':
        prefixLines(() => '> ');
        break;
    }
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(cursorStart, cursorEnd);
    });
  };

  return (
    <div className="format-bar" role="toolbar" aria-label={t('format.toolbar')}>
      {ACTIONS.map(({ key, icon: Icon }) => (
        <button key={key} type="button" className="format-bar__btn" onClick={() => apply(key)} title={t(`format.${key}`)} aria-label={t(`format.${key}`)}>
          <Icon size={16} />
        </button>
      ))}
    </div>
  );
}
