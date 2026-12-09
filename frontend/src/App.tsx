import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { FullPageLoader } from './components/FullPageLoader';
import { AppLayout } from './components/layout/AppLayout';
import { PublicLayout } from './components/layout/PublicLayout';
import { ProtectedRoute } from './components/ProtectedRoute';
import { useAuth } from './hooks/useAuth';
import LoginPage from './pages/Auth/Login';

const LandingPage = lazy(() => import('./pages/Landing/Landing'));
const UpdatesPage = lazy(() => import('./pages/Updates/Updates'));
const ArticlePage = lazy(() => import('./pages/Updates/Article'));
const DashboardPage = lazy(() => import('./pages/Dashboard/Dashboard'));
const SchedulePage = lazy(() => import('./pages/Schedule/Schedule'));
const GradesPage = lazy(() => import('./pages/Grades/Grades'));
const CoursesPage = lazy(() => import('./pages/Courses/Courses'));
const AttendancePage = lazy(() => import('./pages/Attendance/Attendance'));
const LibraryPage = lazy(() => import('./pages/Library/Library'));
const RequestsPage = lazy(() => import('./pages/Requests/Requests'));
const VerifyPage = lazy(() => import('./pages/Requests/Verify'));
const NewsPage = lazy(() => import('./pages/News/News'));
const AdminPage = lazy(() => import('./pages/Admin/Admin'));
const AnalyticsPage = lazy(() => import('./pages/Analytics/Analytics'));
const AdmissionsPage = lazy(() => import('./pages/Admissions/Admissions'));
const FacultyPage = lazy(() => import('./pages/Faculty/Faculty'));
const NotFoundPage = lazy(() => import('./pages/NotFound/NotFound'));

function LoginRoute() {
  const { user, loading } = useAuth();
  if (loading) return <FullPageLoader />;
  return user ? <Navigate to="/dashboard" replace /> : <LoginPage />;
}

export default function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />
        <Route path="/verify/:code" element={<VerifyPage />} />

        {/* Ачык сайт: башкы бет, жаңылыктар жана иш-чаралар */}
        <Route element={<PublicLayout />}>
          <Route index element={<LandingPage />} />
          <Route path="updates" element={<UpdatesPage />} />
          <Route path="updates/:id" element={<ArticlePage />} />
          <Route path="admissions" element={<AdmissionsPage />} />
          <Route path="faculties/:id" element={<FacultyPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>

        <Route
          element={
            <ProtectedRoute>
              <AppLayout />
            </ProtectedRoute>
          }
        >
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="news" element={<ProtectedRoute permissions={['news:read']}><NewsPage /></ProtectedRoute>} />
          <Route path="schedule" element={<ProtectedRoute permissions={['schedule:read']}><SchedulePage /></ProtectedRoute>} />
          <Route path="grades" element={<ProtectedRoute permissions={['grades:read_own', 'grades:read_all']}><GradesPage /></ProtectedRoute>} />
          <Route path="courses" element={<ProtectedRoute permissions={['courses:read']}><CoursesPage /></ProtectedRoute>} />
          <Route path="attendance" element={<ProtectedRoute permissions={['attendance:read_own', 'attendance:read_all']}><AttendancePage /></ProtectedRoute>} />
          <Route path="library" element={<ProtectedRoute permissions={['library:read']}><LibraryPage /></ProtectedRoute>} />
          <Route path="requests" element={<ProtectedRoute permissions={['requests:create', 'requests:manage']}><RequestsPage /></ProtectedRoute>} />
          <Route path="analytics" element={<ProtectedRoute permissions={['analytics:view']}><AnalyticsPage /></ProtectedRoute>} />
          <Route path="admin" element={<ProtectedRoute permissions={['users:read', 'groups:manage', 'faculties:manage', 'applications:manage', 'system:manage']}><AdminPage /></ProtectedRoute>} />
        </Route>
      </Routes>
    </Suspense>
  );
}
