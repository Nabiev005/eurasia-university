import { Compass } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/ui';
import './NotFound.css';

export default function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="not-found card">
      <span className="not-found__code">404</span>
      <EmptyState
        icon={Compass}
        title={t('notFound.title')}
        description={t('notFound.text')}
        action={
          <Link to="/" className="btn btn--primary">
            {t('notFound.back')}
          </Link>
        }
      />
    </div>
  );
}
