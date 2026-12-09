import { EyeOff, FileText, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, EmptyState, Modal, SkeletonRows } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage, requestsApi } from '../../services/api';
import type { CertificateTemplate, TemplateInput } from '../../services/types';
import { CertificateText } from './Certificate';

/** Backend'деги TEMPLATE_PLACEHOLDERS менен бирдей. Мисал маани — алдын ала көрүү үчүн гана. */
const PLACEHOLDERS: Array<{ key: string; sample: string }> = [
  { key: 'аты_жөнү', sample: 'Асанов Бакыт Нурланович' },
  { key: 'факультет', sample: 'Экономика факультети' },
  { key: 'курс', sample: '2' },
  { key: 'группа', sample: 'ЭК-24' },
  { key: 'студ_билет', sample: '240123' },
  { key: 'максаты', sample: 'Социалдык фондго көрсөтүү үчүн' },
  { key: 'окуу_жылы', sample: '2026–2027' },
  { key: 'күнү', sample: '09.12.2026' },
];

const fillSample = (text: string) => PLACEHOLDERS.reduce((acc, p) => acc.split(`{${p.key}}`).join(p.sample), text);

const EMPTY: TemplateInput = { title: '', heading: 'СПРАВКА', body: '', isActive: true, sortOrder: 100 };

interface Props {
  open: boolean;
  onClose: () => void;
}

export function TemplatesModal({ open, onClose }: Props) {
  const { t } = useTranslation();
  const toast = useToast();
  const [items, setItems] = useState<CertificateTemplate[] | null>(null);
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<TemplateInput>(EMPTY);
  const [saving, setSaving] = useState(false);
  const bodyRef = useRef<HTMLTextAreaElement>(null);

  const load = async (selectId?: string) => {
    try {
      const list = await requestsApi.templates();
      setItems(list);
      const pick = list.find((x) => x.id === selectId) ?? (selectId === undefined ? list[0] : undefined);
      if (pick) select(pick);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  useEffect(() => {
    if (!open) return;
    setItems(null);
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const select = (tpl: CertificateTemplate) => {
    setEditingId(tpl.id);
    setForm({ title: tpl.title, heading: tpl.heading, body: tpl.body, isActive: tpl.isActive, sortOrder: tpl.sortOrder });
  };

  const startNew = () => {
    setEditingId('new');
    const maxOrder = Math.max(0, ...(items ?? []).map((x) => x.sortOrder));
    setForm({ ...EMPTY, sortOrder: maxOrder + 10 });
  };

  /** Белгини курсордун ордуна коёт. */
  const insert = (key: string) => {
    const el = bodyRef.current;
    const token = `{${key}}`;
    if (!el) return setForm((f) => ({ ...f, body: f.body + token }));
    const start = el.selectionStart ?? form.body.length;
    const end = el.selectionEnd ?? start;
    const body = form.body.slice(0, start) + token + form.body.slice(end);
    setForm((f) => ({ ...f, body }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const save = async () => {
    if (form.title.trim().length < 2 || form.body.trim().length < 10) {
      toast.error(t('requests.templates.fillRequired'));
      return;
    }
    setSaving(true);
    try {
      const saved = editingId === 'new' ? await requestsApi.createTemplate(form) : await requestsApi.updateTemplate(editingId!, form);
      toast.success(t('requests.templates.saved'));
      await load(saved.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!editingId || editingId === 'new') return;
    if (!window.confirm(t('requests.templates.confirmDelete'))) return;
    try {
      const res = await requestsApi.deleteTemplate(editingId);
      toast.success(res.hidden ? t('requests.templates.hiddenInstead') : t('requests.templates.deleted'));
      setEditingId(null);
      await load(res.hidden ? editingId : undefined);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Modal open={open} size="lg" title={t('requests.templates.title')} onClose={onClose}>
      {!items ? (
        <SkeletonRows rows={5} />
      ) : (
        <div className="templates">
          <aside className="templates__list">
            <button type="button" className="btn btn--secondary btn--sm btn--block" onClick={startNew}>
              <Plus size={15} /> {t('requests.templates.add')}
            </button>
            {items.length === 0 && <EmptyState icon={FileText} title={t('requests.templates.empty')} />}
            <ul>
              {items.map((tpl) => (
                <li key={tpl.id}>
                  <button
                    type="button"
                    className={`templates__item ${editingId === tpl.id ? 'templates__item--active' : ''}`}
                    onClick={() => select(tpl)}
                  >
                    <span>{tpl.title}</span>
                    {!tpl.isActive && <EyeOff size={14} aria-label={t('requests.templates.hidden')} />}
                  </button>
                </li>
              ))}
              {editingId === 'new' && (
                <li>
                  <span className="templates__item templates__item--active">{form.title || t('requests.templates.newTitle')}</span>
                </li>
              )}
            </ul>
          </aside>

          {editingId ? (
            <div className="templates__editor form">
              <label className="field">
                <span className="field__label">{t('requests.templates.name')}</span>
                <input
                  className="input"
                  value={form.title}
                  maxLength={120}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={t('requests.templates.namePlaceholder')}
                />
              </label>
              <div className="templates__row">
                <label className="field">
                  <span className="field__label">{t('requests.templates.heading')}</span>
                  <input className="input" value={form.heading} maxLength={120} onChange={(e) => setForm({ ...form, heading: e.target.value })} />
                </label>
                <label className="field templates__order">
                  <span className="field__label">{t('requests.templates.order')}</span>
                  <input
                    className="input"
                    type="number"
                    min={0}
                    max={10000}
                    value={form.sortOrder}
                    onChange={(e) => setForm({ ...form, sortOrder: Number(e.target.value) || 0 })}
                  />
                </label>
              </div>
              <div className="field">
                <span className="field__label">{t('requests.templates.body')}</span>
                <div className="templates__chips" role="toolbar" aria-label={t('requests.templates.placeholders')}>
                  {PLACEHOLDERS.map((p) => (
                    <button key={p.key} type="button" className="chip" onClick={() => insert(p.key)} title={p.sample}>
                      {`{${p.key}}`}
                    </button>
                  ))}
                </div>
                <textarea
                  ref={bodyRef}
                  className="textarea templates__body"
                  value={form.body}
                  maxLength={5000}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                />
                <span className="field__hint">{t('requests.templates.bodyHint')}</span>
              </div>
              <label className="checkbox">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                {t('requests.templates.active')}
              </label>

              <div className="templates__preview">
                <span className="field__label">
                  {t('requests.templates.preview')} <Badge tone="neutral">{t('requests.templates.sample')}</Badge>
                </span>
                <div className="certificate certificate--mini">
                  <h2 className="certificate__heading">{form.heading || 'СПРАВКА'}</h2>
                  <CertificateText text={fillSample(form.body)} />
                </div>
              </div>

              <div className="templates__actions">
                {editingId !== 'new' && (
                  <button type="button" className="btn btn--ghost" onClick={() => void remove()}>
                    <Trash2 size={16} /> {t('common.delete')}
                  </button>
                )}
                <button type="button" className="btn btn--primary" onClick={() => void save()} disabled={saving}>
                  <Save size={16} /> {t('common.save')}
                </button>
              </div>
            </div>
          ) : (
            <EmptyState icon={FileText} title={t('requests.templates.pick')} />
          )}
        </div>
      )}
    </Modal>
  );
}
