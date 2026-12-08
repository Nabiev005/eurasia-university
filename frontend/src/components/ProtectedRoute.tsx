import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { usePermissions } from '../hooks/usePermissions';
import type { Permission } from '../services/types';
import { FullPageLoader } from './FullPageLoader';

interface Props {
  children: ReactNode;
  /** Берилсе, жок дегенде бири талап кылынат. */
  permissions?: Permission[];
}

export function ProtectedRoute({ children, permissions }: Props) {
  const { user, loading } = useAuth();
  const { can } = usePermissions();
  const location = useLocation();

  if (loading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (permissions && !can(...permissions)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}
