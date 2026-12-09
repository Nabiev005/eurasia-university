import { Bug, BookOpen, History, Inbox, Layers, School, Users, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { usePermissions } from '../../hooks/usePermissions';
import type { Permission } from '../../services/types';
import { ApplicationsTab } from './ApplicationsTab';
import { AuditTab } from './AuditTab';
import { CoursesTab } from './CoursesTab';
import { ErrorsTab } from './ErrorsTab';
import { FacultiesTab } from './FacultiesTab';
import { GroupsTab } from './GroupsTab';
import { UsersTab } from './UsersTab';
import './Admin.css';

type TabKey = 'faculties' | 'groups' | 'courses' | 'users' | 'applications' | 'audit' | 'errors';

const TABS: Array<{ key: TabKey; icon: LucideIcon; permission: Permission }> = [
  { key: 'users', icon: Users, permission: 'users:read' },
  { key: 'faculties', icon: School, permission: 'faculties:read' },
  { key: 'groups', icon: Layers, permission: 'groups:read' },
  { key: 'courses', icon: BookOpen, permission: 'groups:manage' },
  { key: 'applications', icon: Inbox, permission: 'applications:manage' },
  { key: 'audit', icon: History, permission: 'system:manage' },
  { key: 'errors', icon: Bug, permission: 'system:manage' },
];

export default function AdminPage() {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const tabs = TABS.filter((tab) => can(tab.permission));
  // ?tab=applications — билдирүүдөн түз ачуу үчүн
  const [params, setParams] = useSearchParams();
  const fromUrl = tabs.find((tab) => tab.key === params.get('tab'))?.key;
  const [selected, setSelected] = useState<TabKey>(tabs[0]?.key ?? 'faculties');
  const active = fromUrl ?? selected;
  const setActive = (key: TabKey) => {
    setSelected(key);
    if (params.has('tab')) {
      params.delete('tab');
      setParams(params, { replace: true });
    }
  };

  return (
    <div className="page admin">
      <header className="page-header">
        <div>
          <h1 className="page-header__title">{t('admin.title')}</h1>
          <p className="page-header__subtitle">{t('admin.subtitle')}</p>
        </div>
      </header>

      <div className="tabs" role="tablist">
        {tabs.map(({ key, icon: Icon }) => (
          <button key={key} role="tab" aria-selected={active === key} className={`tabs__item ${active === key ? 'tabs__item--active' : ''}`} onClick={() => setActive(key)}>
            <Icon size={16} /> {t(`admin.tabs.${key}`)}
          </button>
        ))}
      </div>

      {active === 'users' && <UsersTab />}
      {active === 'faculties' && <FacultiesTab />}
      {active === 'groups' && <GroupsTab />}
      {active === 'courses' && <CoursesTab />}
      {active === 'applications' && <ApplicationsTab />}
      {active === 'audit' && <AuditTab />}
      {active === 'errors' && <ErrorsTab />}
    </div>
  );
}
