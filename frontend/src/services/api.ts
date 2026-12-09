import axios, { AxiosError } from 'axios';
import i18n from '../i18n';
import type {
  Analytics,
  AppNotification,
  Application,
  ApplicationStatus,
  AuditEntry,
  BulkResult,
  BulkRow,
  ErrorEntry,
  LoginResponse,
  PublicFacultyDetail,
  AttendanceRow,
  AttendanceStatus,
  Book,
  CertificateRequest,
  CertificateTemplate,
  Course,
  CourseMaterial,
  CurrentUser,
  DashboardData,
  Faculty,
  Group,
  GroupGradeRow,
  MyAttendance,
  MyGrades,
  News,
  PublicHome,
  PublicNewsArticle,
  PublicNewsCard,
  Paginated,
  RequestStatus,
  SignerProfile,
  TemplateInput,
  Role,
  ScheduleEntry,
  StudentRef,
  User,
  VerifyResult,
} from './types';

export const TOKEN_KEY = 'eiu_token';
export const UNAUTHORIZED_EVENT = 'eiu:unauthorized';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  timeout: 20_000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['X-Lang'] = i18n.language;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error: AxiosError) => {
    const isLogin = /\/auth\/(login|google|2fa|change-password)/.test(error.config?.url ?? '');
    if (error.response?.status === 401 && !isLogin) {
      localStorage.removeItem(TOKEN_KEY);
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    return Promise.reject(error);
  },
);

/** Сервер кайтарган (которулган) ката билдирүүсүн алат. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message;
    if (message) return message;
    if (!error.response) return i18n.t('errors.network');
  }
  return i18n.t('errors.generic');
}

const data = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data);

type Clean<T> = { [K in keyof T]?: T[K] | null | '' };
type Params = Record<string, string | number | undefined>;

/* ---------------- Auth ---------------- */
export const authApi = {
  /** Google Identity Services берген ID-токен (credential) менен кирүү */
  login: (login: string, password: string) => data(api.post<LoginResponse>('/auth/login', { login, password })),
  /** 2FA: сырсөздөн кийин колдонмодогу 6 сандуу код */
  verifyMfa: (mfaToken: string, code: string) =>
    data(api.post<{ token: string; user: CurrentUser }>('/auth/2fa', { mfaToken, code })),
  setupTotp: () => data(api.post<{ secret: string; otpauthUrl: string }>('/auth/2fa/setup')),
  enableTotp: (code: string) => api.post('/auth/2fa/enable', { code }),
  disableTotp: (code: string) => api.post('/auth/2fa/disable', { code }),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post('/auth/change-password', { currentPassword, newPassword }),
  google: (credential: string) => data(api.post<LoginResponse>('/auth/google', { credential })),
  me: () => data(api.get<CurrentUser>('/auth/me')),
};

/* ---------------- Dashboard ---------------- */
export const dashboardApi = {
  get: () => data(api.get<DashboardData>('/dashboard')),
};

/* ---------------- Users ---------------- */
export interface UserPayload {
  email?: string | null;
  login?: string | null;
  /** Бош болсо өзгөрбөйт (түзөтүүдө) */
  password?: string;
  firstName: string;
  lastName: string;
  middleName?: string | null;
  role: Role;
  phone?: string | null;
  studentId?: string | null;
  groupId?: string | null;
  facultyId?: string | null;
  isActive?: boolean;
}
export const usersApi = {
  list: (params: Params) => data(api.get<Paginated<User>>('/users', { params })),
  create: (body: UserPayload) => data(api.post<User>('/users', body)),
  update: (id: string, body: Partial<UserPayload>) => data(api.patch<User>(`/users/${id}`, body)),
  remove: (id: string) => api.delete(`/users/${id}`),
  bulk: (body: { role: 'STUDENT' | 'TEACHER'; groupId?: string; facultyId?: string; dryRun?: boolean; rows: BulkRow[] }) =>
    data(api.post<BulkResult>('/users/bulk', body, { timeout: 180_000 })),
  resetPassword: (id: string) => data(api.post<{ login: string; password: string }>(`/users/${id}/reset-password`)),
  resetTotp: (id: string) => api.post(`/users/${id}/reset-2fa`),
};

/* ---------------- Notifications (🔔) ---------------- */
export const notificationsApi = {
  list: () => data(api.get<{ items: AppNotification[]; unread: number }>('/notifications')),
  read: (id: string) => api.post(`/notifications/${id}/read`),
  readAll: () => api.post('/notifications/read-all'),
};

/* ---------------- Абитуриенттер, аналитика, система ---------------- */
export const applicationsApi = {
  list: (params?: Params) =>
    data(api.get<Paginated<Application> & { counts: Partial<Record<ApplicationStatus, number>> }>('/applications', { params })),
  update: (id: string, body: { status?: ApplicationStatus; note?: string | null }) =>
    data(api.patch<Application>(`/applications/${id}`, body)),
  remove: (id: string) => api.delete(`/applications/${id}`),
};

export const analyticsApi = {
  get: () => data(api.get<Analytics>('/analytics')),
};

export const systemApi = {
  audit: (params?: Params) => data(api.get<Paginated<AuditEntry>>('/system/audit', { params })),
  errors: (params?: Params) => data(api.get<Paginated<ErrorEntry>>('/system/errors', { params })),
  clearErrors: () => api.delete('/system/errors'),
  cleanup: () => data(api.post<{ uploads: number; notifications: number }>('/system/cleanup')),
};

/* ---------------- Faculties & groups ---------------- */
export const facultiesApi = {
  list: () => data(api.get<Faculty[]>('/faculties')),
  create: (body: Clean<Faculty>) => data(api.post<Faculty>('/faculties', body)),
  update: (id: string, body: Clean<Faculty>) => data(api.patch<Faculty>(`/faculties/${id}`, body)),
  remove: (id: string) => api.delete(`/faculties/${id}`),
};

export const groupsApi = {
  list: (facultyId?: string) => data(api.get<Group[]>('/groups', { params: { facultyId } })),
  students: (id: string) => data(api.get<StudentRef[]>(`/groups/${id}/students`)),
  create: (body: { name: string; year: number; facultyId: string }) => data(api.post<Group>('/groups', body)),
  update: (id: string, body: Partial<{ name: string; year: number; facultyId: string }>) =>
    data(api.patch<Group>(`/groups/${id}`, body)),
  remove: (id: string) => api.delete(`/groups/${id}`),
};

/* ---------------- Courses ---------------- */
export interface CoursePayload {
  name: string;
  code: string;
  credits: number;
  semester: number;
  description?: string | null;
  facultyId?: string | null;
  teacherId?: string | null;
  groupIds: string[];
}
export const coursesApi = {
  list: (params?: Params) => data(api.get<Course[]>('/courses', { params })),
  get: (id: string) => data(api.get<Course>(`/courses/${id}`)),
  create: (body: CoursePayload) => data(api.post<Course>('/courses', body)),
  update: (id: string, body: Partial<CoursePayload>) => data(api.patch<Course>(`/courses/${id}`, body)),
  remove: (id: string) => api.delete(`/courses/${id}`),
  addMaterial: (id: string, body: Clean<CourseMaterial>) =>
    data(api.post<CourseMaterial>(`/courses/${id}/materials`, body)),
  removeMaterial: (id: string, materialId: string) => api.delete(`/courses/${id}/materials/${materialId}`),
};

/* ---------------- Schedule ---------------- */
export interface SchedulePayload {
  groupId: string;
  courseId: string;
  teacherId?: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  type: string;
}
export const scheduleApi = {
  list: (params?: Params) => data(api.get<ScheduleEntry[]>('/schedule', { params })),
  create: (body: SchedulePayload) => data(api.post<ScheduleEntry>('/schedule', body)),
  update: (id: string, body: Partial<SchedulePayload>) => data(api.patch<ScheduleEntry>(`/schedule/${id}`, body)),
  remove: (id: string) => api.delete(`/schedule/${id}`),
};

/* ---------------- Grades ---------------- */
export const gradesApi = {
  my: () => data(api.get<MyGrades>('/grades/my')),
  list: (courseId: string, groupId: string) =>
    data(api.get<GroupGradeRow[]>('/grades', { params: { courseId, groupId } })),
  upsert: (body: { studentId: string; courseId: string; module1: number; module2: number; exam: number }) =>
    data(api.put('/grades', body)),
};

/* ---------------- Attendance ---------------- */
export const attendanceApi = {
  my: () => data(api.get<MyAttendance>('/attendance/my')),
  list: (courseId: string, groupId: string, date: string) =>
    data(api.get<AttendanceRow[]>('/attendance', { params: { courseId, groupId, date } })),
  bulk: (body: { courseId: string; date: string; records: Array<{ studentId: string; status: AttendanceStatus }> }) =>
    data(api.post<{ saved: number }>('/attendance/bulk', body)),
};

/* ---------------- Library ---------------- */
export const libraryApi = {
  list: (params?: Params) =>
    data(api.get<{ items: Book[]; categories: Array<{ name: string; count: number }> }>('/library', { params })),
  create: (body: Clean<Book>) => data(api.post<Book>('/library', body)),
  update: (id: string, body: Clean<Book>) => data(api.patch<Book>(`/library/${id}`, body)),
  remove: (id: string) => api.delete(`/library/${id}`),
};

/* ---------------- News ---------------- */
export const newsApi = {
  list: (params?: Params) => data(api.get<Paginated<News>>('/news', { params })),
  get: (id: string) => data(api.get<News>(`/news/${id}`)),
  create: (body: Partial<News>) => data(api.post<News>('/news', body)),
  update: (id: string, body: Partial<News>) => data(api.patch<News>(`/news/${id}`, body)),
  remove: (id: string) => api.delete(`/news/${id}`),
};

/* ---------------- Public (лендинг, кирүүсүз) ---------------- */
/* ---------------- Uploads (сүрөттөр) ---------------- */
export const uploadsApi = {
  image: (blob: Blob) =>
    data(api.post<{ id: string; url: string }>('/uploads', blob, { headers: { 'Content-Type': blob.type }, timeout: 60_000 })),
};

export const publicApi = {
  config: () => data(api.get<{ googleClientId: string | null }>('/public/config')),
  home: () => data(api.get<PublicHome>('/public/home')),
  news: (params?: Params) => data(api.get<Paginated<PublicNewsCard>>('/public/news', { params })),
  article: (id: string) => data(api.get<PublicNewsArticle>(`/public/news/${id}`)),
  faculties: () => data(api.get<Array<{ id: string; name: string; code: string }>>('/public/faculties')),
  faculty: (id: string) => data(api.get<PublicFacultyDetail>(`/public/faculties/${id}`)),
  apply: (body: { fullName: string; phone: string; email?: string; facultyId?: string; program?: string; message?: string; website?: string }) =>
    api.post('/public/applications', body),
};

/* ---------------- Requests (справкалар) ---------------- */
export const requestsApi = {
  my: () => data(api.get<CertificateRequest[]>('/requests/my')),
  list: (status?: RequestStatus) => data(api.get<CertificateRequest[]>('/requests', { params: { status } })),
  create: (body: { templateId: string; purpose?: string }) => data(api.post<CertificateRequest>('/requests', body)),
  preview: (id: string) => data(api.get<{ heading: string; body: string }>(`/requests/${id}/preview`)),
  templates: () => data(api.get<CertificateTemplate[]>('/requests/templates')),
  createTemplate: (body: TemplateInput) => data(api.post<CertificateTemplate>('/requests/templates', body)),
  updateTemplate: (id: string, body: TemplateInput) => data(api.put<CertificateTemplate>(`/requests/templates/${id}`, body)),
  deleteTemplate: (id: string) => data(api.delete<{ deleted: boolean; hidden: boolean }>(`/requests/templates/${id}`)),
  signer: () => data(api.get<SignerProfile>('/requests/signer')),
  updateSigner: (body: { position: string | null; signatureUrl: string | null; stampUrl: string | null }) =>
    data(api.put<SignerProfile>('/requests/signer', body)),
  review: (id: string, body: { status: 'APPROVED' | 'REJECTED'; comment?: string; heading?: string; body?: string }) =>
    data(api.patch<CertificateRequest>(`/requests/${id}`, body)),
  verify: (code: string) => data(api.get<VerifyResult>(`/requests/verify/${encodeURIComponent(code)}`)),
};
