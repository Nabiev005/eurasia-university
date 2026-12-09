import { SITE } from '../config/site';
import { escapeHtml } from './csv';

export interface Credential {
  fullName: string;
  group?: string | null;
  studentId?: string | null;
  login: string;
  password: string;
}

interface Labels {
  title: string;
  site: string;
  login: string;
  password: string;
  group: string;
  studentId: string;
  note: string;
}

/**
 * Логин-сырсөздөрдү кесип таратууга ыңгайлуу карточкалар түрүндө басып чыгарат
 * (группалар боюнча иреттелет). Өзүнчө терезеде ачылат — порталдын стилдерине көз каранды эмес.
 */
export function printCredentials(items: Credential[], labels: Labels) {
  const win = window.open('', '_blank', 'width=900,height=700');
  if (!win) return false;
  const site = SITE.url.replace(/^https?:\/\//, '');
  const sorted = [...items].sort((a, b) => (a.group ?? '').localeCompare(b.group ?? '') || a.fullName.localeCompare(b.fullName));
  const cards = sorted
    .map(
      (c) => `
      <div class="card">
        <div class="name">${escapeHtml(c.fullName)}</div>
        ${c.group ? `<div class="meta">${escapeHtml(labels.group)}: <b>${escapeHtml(c.group)}</b>${c.studentId ? ` · ${escapeHtml(labels.studentId)}: <b>${escapeHtml(c.studentId)}</b>` : ''}</div>` : ''}
        <table>
          <tr><td>${escapeHtml(labels.site)}</td><td><b>${escapeHtml(site)}</b></td></tr>
          <tr><td>${escapeHtml(labels.login)}</td><td class="mono">${escapeHtml(c.login)}</td></tr>
          <tr><td>${escapeHtml(labels.password)}</td><td class="mono">${escapeHtml(c.password)}</td></tr>
        </table>
        <div class="note">${escapeHtml(labels.note)}</div>
      </div>`,
    )
    .join('');
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>${escapeHtml(labels.title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 16px; font-family: Arial, sans-serif; color: #0f172a; }
  h1 { font-size: 16px; margin: 0 0 12px; }
  .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .card { border: 1px dashed #94a3b8; border-radius: 6px; padding: 10px 12px; break-inside: avoid; page-break-inside: avoid; }
  .name { font-weight: bold; font-size: 14px; margin-bottom: 2px; }
  .meta { font-size: 11px; color: #475569; margin-bottom: 6px; }
  table { border-collapse: collapse; width: 100%; font-size: 12px; }
  td { padding: 2px 0; } td:first-child { color: #64748b; width: 40%; }
  .mono { font-family: Consolas, monospace; font-size: 14px; font-weight: bold; letter-spacing: 0.04em; }
  .note { margin-top: 6px; font-size: 10px; color: #64748b; }
  @media print { body { margin: 8mm; } h1 { display: none; } }
</style></head><body>
<h1>${escapeHtml(labels.title)} (${items.length})</h1>
<div class="grid">${cards}</div>
<script>window.onload = function () { window.print(); };</script>
</body></html>`);
  win.document.close();
  return true;
}
