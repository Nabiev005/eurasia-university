import { AlertTriangle, CheckCircle2, Download, FileUp, Printer, Upload } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal } from '../../components/ui';
import { useToast } from '../../hooks/useToast';
import { getErrorMessage, usersApi } from '../../services/api';
import type { BulkCreated, BulkResult, BulkRow, Faculty, Group } from '../../services/types';
import { downloadCsv, parseDelimited, readTextFile } from '../../utils/csv';
import { printCredentials } from '../../utils/printCredentials';

type Field = keyof BulkRow;
const DEFAULT_ORDER: Field[] = ['lastName', 'firstName', 'middleName', 'studentId', 'group', 'email', 'phone'];

/** Тилкенин аталышын талаага дал келтирүү (кыргызча, орусча, англисче). */
const ALIASES: Array<[Field, RegExp]> = [
  ['middleName', /атасы|отчеств|middle/i],
  ['lastName', /фамил|last|surname/i],
  ['firstName', /^(аты|имя|first|name)|аты$/i],
  ['studentId', /билет|зачет|student|№/i],
  ['group', /групп|group/i],
  ['email', /mail|почта/i],
  ['phone', /телеф|phone|тел\.?$/i],
  ['login', /логин|login/i],
];

function detectColumns(header: string[]): Field[] | null {
  const mapped = header.map((h) => ALIASES.find(([, re]) => re.test(h.trim()))?.[0]);
  return mapped.includes('lastName') && mapped.includes('firstName') ? (mapped as Field[]) : null;
}

function toRows(text: string): BulkRow[] {
  const table = parseDelimited(text);
  if (!table.length) return [];
  const header = detectColumns(table[0]);
  const columns = header ?? DEFAULT_ORDER;
  return (header ? table.slice(1) : table).map((cells) => {
    const row: BulkRow = { lastName: '', firstName: '' };
    columns.forEach((field, i) => {
      if (field && cells[i]) row[field] = cells[i];
    });
    return row;
  });
}

/** Бир сурамда 50 колдонуучу — Vercel функциясынын убакыт чегине батат. */
const CHUNK = 50;

export function ImportUsersModal({
  open,
  onClose,
  onDone,
  groups,
  faculties,
}: {
  open: boolean;
  onClose: () => void;
  onDone: () => void;
  groups: Group[];
  faculties: Faculty[];
}) {
  const { t } = useTranslation();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [role, setRole] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [groupId, setGroupId] = useState('');
  const [facultyId, setFacultyId] = useState('');
  const [text, setText] = useState('');
  const [check, setCheck] = useState<BulkResult | null>(null);
  const [created, setCreated] = useState<BulkCreated[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);

  const rows = useMemo(() => toRows(text), [text]);
  const errorsByRow = useMemo(() => {
    const m = new Map<number, string[]>();
    check?.errors.forEach((e) => m.set(e.row, [...(m.get(e.row) ?? []), t(`import.errors.${e.code}`, { defaultValue: e.code, value: e.value })]));
    return m;
  }, [check, t]);

  const reset = () => {
    setText('');
    setCheck(null);
    setCreated(null);
    setProgress(0);
  };
  const close = () => {
    if (created && !window.confirm(t('import.closeConfirm'))) return;
    reset();
    onClose();
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    setText(await readTextFile(file));
    setCheck(null);
    if (fileRef.current) fileRef.current.value = '';
  };

  const payload = (part: BulkRow[], dryRun: boolean) => ({
    role,
    groupId: role === 'STUDENT' ? groupId || undefined : undefined,
    facultyId: role === 'TEACHER' ? facultyId || undefined : undefined,
    dryRun,
    rows: part,
  });

  /** Кайталанган билеттерди бөлүктөр арасында да табуу үчүн бардыгын бир текшеребиз (200гө чейин бир сурам). */
  const validate = async () => {
    setBusy(true);
    setCheck(null);
    try {
      const results: BulkResult = { created: [], errors: [], valid: 0 };
      for (let i = 0; i < rows.length; i += 200) {
        const res = await usersApi.bulk(payload(rows.slice(i, i + 200), true));
        results.errors.push(...res.errors.map((e) => ({ ...e, row: e.row + i })));
        results.valid += res.valid;
      }
      // Бөлүктөр арасындагы кайталанган билеттер
      const seen = new Map<string, number>();
      rows.forEach((r, i) => {
        const id = r.studentId?.trim().toUpperCase();
        if (!id) return;
        if (seen.has(id)) results.errors.push({ row: i + 1, code: 'STUDENT_ID_EXISTS', value: id });
        else seen.set(id, i);
      });
      setCheck(results);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const importAll = async () => {
    setBusy(true);
    const done: BulkCreated[] = [];
    try {
      for (let i = 0; i < rows.length; i += CHUNK) {
        const res = await usersApi.bulk(payload(rows.slice(i, i + CHUNK), false));
        if (res.errors.length) {
          setCheck({ ...res, errors: res.errors.map((e) => ({ ...e, row: e.row + i })) });
          throw new Error(t('import.partialError', { count: done.length }));
        }
        done.push(...res.created);
        setProgress(done.length);
      }
      toast.success(t('import.success', { count: done.length }));
    } catch (err) {
      toast.error(err instanceof Error && !('isAxiosError' in err) ? err.message : getErrorMessage(err));
    } finally {
      if (done.length) {
        setCreated(done);
        onDone();
      }
      setBusy(false);
    }
  };

  const fullName = (c: BulkCreated) => [c.lastName, c.firstName, c.middleName].filter(Boolean).join(' ');

  const print = () => {
    if (!created) return;
    const ok = printCredentials(
      created.map((c) => ({ fullName: fullName(c), group: c.group, studentId: c.studentId, login: c.login, password: c.password })),
      {
        title: t('import.printTitle'),
        site: t('import.printSite'),
        login: t('auth.login'),
        password: t('auth.password'),
        group: t('admin.group'),
        studentId: t('admin.studentId'),
        note: t('import.printNote'),
      },
    );
    if (!ok) toast.error(t('import.popupBlocked'));
  };

  const exportCsv = () => {
    if (!created) return;
    downloadCsv(`logins-${new Date().toISOString().slice(0, 10)}.csv`, [
      [t('admin.fullName'), t('admin.group'), t('admin.studentId'), t('auth.login'), t('auth.password')],
      ...created.map((c) => [fullName(c), c.group, c.studentId, c.login, c.password]),
    ]);
  };

  const template = () =>
    downloadCsv(
      role === 'STUDENT' ? 'students-template.csv' : 'teachers-template.csv',
      role === 'STUDENT'
        ? [
            ['Фамилиясы', 'Аты', 'Атасынын аты', 'Студенттик билет', 'Группа', 'Email', 'Телефон'],
            ['Асанов', 'Бакыт', 'Асанович', '2026-0001', groups[0]?.name ?? 'ИСТ-1-26', '', '+996 555 000 000'],
          ]
        : [
            ['Фамилиясы', 'Аты', 'Атасынын аты', '', '', 'Email', 'Телефон'],
            ['Исакова', 'Айгүл', 'Бекболотовна', '', '', 'a.isakova@gmail.com', ''],
          ],
    );

  const hasErrors = (check?.errors.length ?? 0) > 0;

  return (
    <Modal
      open={open}
      size="lg"
      title={t('import.title')}
      onClose={close}
      footer={
        created ? (
          <>
            <button className="btn btn--secondary" onClick={exportCsv}>
              <Download size={16} /> {t('import.downloadCsv')}
            </button>
            <button className="btn btn--primary" onClick={print}>
              <Printer size={16} /> {t('import.print')}
            </button>
          </>
        ) : (
          <>
            <button className="btn btn--secondary" onClick={close} disabled={busy}>
              {t('common.cancel')}
            </button>
            {check && !hasErrors ? (
              <button className="btn btn--primary" onClick={() => void importAll()} disabled={busy}>
                <Upload size={16} /> {busy ? t('import.importing', { done: progress, total: rows.length }) : t('import.importN', { count: rows.length })}
              </button>
            ) : (
              <button className="btn btn--primary" onClick={() => void validate()} disabled={busy || !rows.length}>
                <CheckCircle2 size={16} /> {busy ? t('common.loading') : t('import.validate', { count: rows.length })}
              </button>
            )}
          </>
        )
      }
    >
      {created ? (
        <div className="import">
          <div className="import__notice import__notice--success">
            <CheckCircle2 size={18} />
            <span>{t('import.createdNotice', { count: created.length })}</span>
          </div>
          <div className="import__notice import__notice--warning">
            <AlertTriangle size={18} />
            <span>{t('import.passwordsOnce')}</span>
          </div>
          <div className="table-wrap import__table">
            <table className="table">
              <thead>
                <tr>
                  <th>{t('admin.fullName')}</th>
                  <th>{t('admin.group')}</th>
                  <th>{t('auth.login')}</th>
                  <th>{t('auth.password')}</th>
                </tr>
              </thead>
              <tbody>
                {created.map((c) => (
                  <tr key={c.id}>
                    <td>{fullName(c)}</td>
                    <td>{c.group ?? '—'}</td>
                    <td className="mono">{c.login}</td>
                    <td className="mono">{c.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="import">
          <div className="form-grid">
            <label className="field">
              <span className="field__label">{t('admin.role')}</span>
              <select
                className="select"
                value={role}
                onChange={(e) => {
                  setRole(e.target.value as 'STUDENT' | 'TEACHER');
                  setCheck(null);
                }}
              >
                <option value="STUDENT">{t('roles.STUDENT')}</option>
                <option value="TEACHER">{t('roles.TEACHER')}</option>
              </select>
            </label>
            {role === 'STUDENT' ? (
              <label className="field">
                <span className="field__label">{t('import.defaultGroup')}</span>
                <select
                  className="select"
                  value={groupId}
                  onChange={(e) => {
                    setGroupId(e.target.value);
                    setCheck(null);
                  }}
                >
                  <option value="">{t('import.groupFromFile')}</option>
                  {groups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.name}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="field">
                <span className="field__label">{t('admin.faculty')}</span>
                <select className="select" value={facultyId} onChange={(e) => setFacultyId(e.target.value)}>
                  <option value="">{t('common.notSet')}</option>
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <div className="import__help">
            <p>{t(role === 'STUDENT' ? 'import.helpStudents' : 'import.helpTeachers')}</p>
            <code>{role === 'STUDENT' ? t('import.columnsStudents') : t('import.columnsTeachers')}</code>
            <p className="muted">{t('import.helpLogins')}</p>
          </div>

          <div className="import__actions">
            <input ref={fileRef} type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" hidden onChange={(e) => void onFile(e.target.files?.[0])} />
            <button type="button" className="btn btn--secondary btn--sm" onClick={() => fileRef.current?.click()}>
              <FileUp size={15} /> {t('import.chooseFile')}
            </button>
            <button type="button" className="btn btn--ghost btn--sm" onClick={template}>
              <Download size={15} /> {t('import.template')}
            </button>
          </div>

          <label className="field">
            <span className="field__label">{t('import.pasteLabel')}</span>
            <textarea
              className="textarea import__paste mono"
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setCheck(null);
              }}
              placeholder={t('import.pastePlaceholder')}
              spellCheck={false}
            />
          </label>

          {rows.length > 0 && (
            <>
              {check && (
                <div className={`import__notice ${hasErrors ? 'import__notice--error' : 'import__notice--success'}`}>
                  {hasErrors ? <AlertTriangle size={18} /> : <CheckCircle2 size={18} />}
                  <span>{hasErrors ? t('import.hasErrors', { count: errorsByRow.size }) : t('import.allValid', { count: rows.length })}</span>
                </div>
              )}
              <div className="table-wrap import__table">
                <table className="table">
                  <thead>
                    <tr>
                      <th>#</th>
                      <th>{t('admin.lastName')}</th>
                      <th>{t('admin.firstName')}</th>
                      {role === 'STUDENT' && <th>{t('admin.studentId')}</th>}
                      {role === 'STUDENT' && <th>{t('admin.group')}</th>}
                      <th>{t('admin.email')}</th>
                      {check && <th />}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => {
                      const errs = errorsByRow.get(i + 1);
                      return (
                        <tr key={i} className={errs ? 'import__row--error' : undefined}>
                          <td className="muted">{i + 1}</td>
                          <td>{r.lastName || '—'}</td>
                          <td>{r.firstName || '—'}</td>
                          {role === 'STUDENT' && <td className="mono">{r.studentId || '—'}</td>}
                          {role === 'STUDENT' && <td>{r.group || (groupId ? groups.find((g) => g.id === groupId)?.name : '—')}</td>}
                          <td>{r.email || '—'}</td>
                          {check && <td className="import__err">{errs ? errs.join('; ') : <CheckCircle2 size={15} className="import__ok" />}</td>}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}
