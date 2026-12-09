export type Role = 'ADMIN' | 'DEAN' | 'TEACHER' | 'STUDENT';
export type LessonType = 'LECTURE' | 'PRACTICE' | 'LAB';
export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED';
export type RequestType = 'STUDY_CERTIFICATE' | 'MILITARY_CERTIFICATE' | 'SCHOLARSHIP_CERTIFICATE' | 'ACADEMIC_TRANSCRIPT';
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type MaterialType = 'LECTURE' | 'ASSIGNMENT' | 'LINK' | 'FILE';
export type NewsCategory = 'general' | 'academic' | 'events' | 'sport' | 'science';

export type Permission =
  | 'dashboard:view'
  | 'users:read'
  | 'users:manage'
  | 'faculties:read'
  | 'faculties:manage'
  | 'groups:read'
  | 'groups:manage'
  | 'schedule:read'
  | 'schedule:manage'
  | 'courses:read'
  | 'courses:manage'
  | 'grades:read_own'
  | 'grades:read_all'
  | 'grades:manage'
  | 'attendance:read_own'
  | 'attendance:read_all'
  | 'attendance:manage'
  | 'library:read'
  | 'library:manage'
  | 'news:read'
  | 'news:manage'
  | 'requests:create'
  | 'requests:read_own'
  | 'requests:manage'
  | 'applications:manage'
  | 'analytics:view'
  | 'system:manage';

export interface Ref {
  id: string;
  name: string;
}

export interface PersonRef {
  id: string;
  firstName: string;
  lastName: string;
}

export interface User {
  id: string;
  /** Google аркылуу кирүү үчүн (милдеттүү эмес) */
  email: string | null;
  /** Админ берген логин (милдеттүү эмес) */
  login: string | null;
  firstName: string;
  lastName: string;
  middleName: string | null;
  role: Role;
  phone: string | null;
  isActive: boolean;
  /** Google профилинин сүрөтү (биринчи кирүүдөн кийин) */
  avatarUrl: string | null;
  /** null — колдонуучу порталга али бир да жолу кире элек */
  lastLoginAt: string | null;
  /** Студенттик билеттин номери */
  studentId: string | null;
  groupId: string | null;
  facultyId: string | null;
  createdAt: string;
  group: { id: string; name: string; year: number; faculty: Ref } | null;
  faculty: Ref | null;
}

export interface CurrentUser extends User {
  permissions: Permission[];
  /** Эки баскычтуу текшерүү (2FA) күйүкпү */
  totpEnabled: boolean;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

export interface Faculty {
  id: string;
  name: string;
  code: string;
  description: string | null;
  deanName: string | null;
  _count?: { groups: number; courses: number };
}

export interface Group {
  id: string;
  name: string;
  year: number;
  facultyId: string;
  faculty?: { id: string; name: string; code: string };
  _count?: { students: number; courses: number };
}

export interface StudentRef {
  id: string;
  firstName: string;
  lastName: string;
  middleName: string | null;
  studentId: string | null;
  email: string;
}

export interface CourseMaterial {
  id: string;
  courseId: string;
  title: string;
  type: MaterialType;
  url: string | null;
  description: string | null;
  createdAt: string;
}

export interface Course {
  id: string;
  name: string;
  code: string;
  credits: number;
  semester: number;
  description: string | null;
  facultyId: string | null;
  teacherId: string | null;
  teacher: PersonRef | null;
  faculty: Ref | null;
  groups: Ref[];
  _count: { materials: number };
  materials?: CourseMaterial[];
}

export interface ScheduleEntry {
  id: string;
  groupId: string;
  courseId: string;
  teacherId: string | null;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  room: string;
  type: LessonType;
  course: { id: string; name: string; code: string };
  group: Ref;
  teacher: PersonRef | null;
}

export interface GradeScores {
  module1: number;
  module2: number;
  exam: number;
  total: number;
  letter: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  points: number;
  passed: boolean;
}

export interface MyGradeRow extends GradeScores {
  courseId: string;
  courseName: string;
  courseCode: string;
  credits: number;
  semester: number;
  teacher: string | null;
  updatedAt: string | null;
}

export interface MyGrades {
  rows: MyGradeRow[];
  gpa: number;
  totalCredits: number;
  earnedCredits: number;
}

export interface GroupGradeRow extends GradeScores {
  studentId: string;
  fullName: string;
  studentNumber: string | null;
}

export interface MyAttendance {
  summary: Record<AttendanceStatus, number>;
  rate: number;
  courses: Array<{ courseId: string; courseName: string; total: number; absent: number; rate: number }>;
  recent: Array<{ id: string; date: string; status: AttendanceStatus; note: string | null; course: { id: string; name: string; code: string } }>;
}

export interface AttendanceRow {
  studentId: string;
  fullName: string;
  studentNumber: string | null;
  status: AttendanceStatus | null;
  note: string | null;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number | null;
  category: string;
  isbn: string | null;
  description: string | null;
  fileUrl: string | null;
  /** Мукабанын сүрөтү */
  coverUrl: string | null;
  coverColor: string | null;
}

export interface News {
  id: string;
  title: string;
  summary: string;
  content: string;
  category: NewsCategory;
  imageUrl: string | null;
  /** Иш-чаралар үчүн: качан жана кайда өтөт. */
  eventDate: string | null;
  location: string | null;
  published: boolean;
  /** Галерея */
  images: string[];
  /** Тизменин эң өйдөсүнө бекитилген */
  pinned: boolean;
  /** Пландалган жарыялоо убактысы */
  publishAt: string | null;
  createdAt: string;
  author: PersonRef | null;
}

/* ---------- Ачык башкы бет (лендинг) ---------- */
export type PublicNewsCard = Pick<News, 'id' | 'title' | 'summary' | 'category' | 'imageUrl' | 'eventDate' | 'location' | 'createdAt'> & {
  pinned?: boolean;
};

export interface PublicNewsArticle extends PublicNewsCard {
  content: string;
  images: string[];
  author: { firstName: string; lastName: string } | null;
}

export interface PublicFaculty {
  id: string;
  name: string;
  code: string;
  description: string | null;
  _count: { groups: number; courses: number };
}

export interface PublicHome {
  stats: { students: number; teachers: number; faculties: number; courses: number; books: number };
  faculties: PublicFaculty[];
  news: PublicNewsCard[];
  events: PublicNewsCard[];
}

export interface CertificateRequest {
  id: string;
  userId: string;
  /** Эски суроо-талаптарда гана; жаңыларында title/templateId */
  type: RequestType | null;
  templateId: string | null;
  title: string | null;
  /** Бекитилгенде сакталган справканын тексти жана кол коюучу */
  heading: string | null;
  body: string | null;
  signerName: string | null;
  signerPosition: string | null;
  signatureUrl: string | null;
  stampUrl: string | null;
  purpose: string | null;
  status: RequestStatus;
  comment: string | null;
  verificationCode: string | null;
  verifyUrl: string | null;
  issuedAt: string | null;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    middleName: string | null;
    studentId: string | null;
    group: { name: string; year: number; faculty: { name: string } } | null;
  };
}

export interface CertificateTemplate {
  id: string;
  title: string;
  heading: string;
  body: string;
  isActive: boolean;
  sortOrder: number;
}

export type TemplateInput = Pick<CertificateTemplate, 'title' | 'heading' | 'body' | 'isActive' | 'sortOrder'>;

export interface SignerProfile {
  firstName: string;
  lastName: string;
  position: string | null;
  signatureUrl: string | null;
  stampUrl: string | null;
}

export interface VerifyResult {
  valid: boolean;
  id: string;
  type: RequestType | null;
  title: string | null;
  issuedAt: string;
  signerName: string | null;
  signerPosition: string | null;
  student: { fullName: string; studentId: string | null; group: string | null; year: number | null; faculty: string | null };
}

export interface DashboardData {
  role: Role;
  kpis: Array<{ key: string; value: number; suffix?: string }>;
  barChart: { titleKey: string; data: Array<{ name: string; value: number }> };
  pieChart: { titleKey: string; data: Array<{ name: string; value: number }> };
  today: ScheduleEntry[];
  news: Array<Pick<News, 'id' | 'title' | 'summary' | 'category' | 'createdAt' | 'imageUrl'>>;
}

/* ---------- Билдирүүлөр ---------- */
export type NotificationType = 'GRADE' | 'REQUEST_APPROVED' | 'REQUEST_REJECTED' | 'REQUEST_NEW' | 'NEWS' | 'APPLICATION' | 'SYSTEM';

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  body: string | null;
  link: string | null;
  readAt: string | null;
  createdAt: string;
}

/* ---------- Кирүү (2FA) ---------- */
export type LoginResponse = { token: string; user: CurrentUser } | { mfaRequired: true; mfaToken: string };

/* ---------- Көптөп кошуу ---------- */
export interface BulkRow {
  lastName: string;
  firstName: string;
  middleName?: string | null;
  studentId?: string | null;
  group?: string | null;
  email?: string | null;
  phone?: string | null;
  login?: string | null;
}

export interface BulkCreated {
  id: string;
  lastName: string;
  firstName: string;
  middleName: string | null;
  studentId: string | null;
  group: string | null;
  login: string;
  password: string;
}

export interface BulkResult {
  created: BulkCreated[];
  errors: Array<{ row: number; code: string; value?: string }>;
  valid: number;
}

/* ---------- Абитуриенттер ---------- */
export type ApplicationStatus = 'NEW' | 'CONTACTED' | 'ACCEPTED' | 'REJECTED';

export interface Application {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  facultyId: string | null;
  faculty: Ref | null;
  program: string | null;
  message: string | null;
  status: ApplicationStatus;
  note: string | null;
  createdAt: string;
}

export interface PublicFacultyDetail {
  id: string;
  name: string;
  code: string;
  description: string | null;
  deanName: string | null;
  students: number;
  groups: Array<{ id: string; name: string; year: number }>;
  courses: Array<{ id: string; name: string; code: string; credits: number; semester: number }>;
}

/* ---------- Аналитика ---------- */
export type RiskReason = 'LOW_GPA' | 'LOW_ATTENDANCE' | 'FAILED_COURSES';

export interface Analytics {
  totals: { students: number; groups: number; avgGpa: number | null; attendance: number | null; atRisk: number };
  thresholds: { gpa: number; attendance: number; minAttendanceRecords: number };
  groups: Array<{
    id: string;
    name: string;
    year: number;
    faculty: { id: string; code: string; name: string };
    students: number;
    avgGpa: number | null;
    attendance: number | null;
    atRisk: number;
  }>;
  atRisk: Array<{
    id: string;
    fullName: string;
    studentId: string | null;
    group: string;
    gpa: number;
    attendance: number | null;
    failed: string[];
    reasons: RiskReason[];
  }>;
}

/* ---------- Система ---------- */
export interface AuditEntry {
  id: string;
  action: string;
  entity: string;
  entityId: string | null;
  method: string;
  path: string;
  status: number;
  ip: string | null;
  createdAt: string;
  actor: { id: string; firstName: string; lastName: string; role: Role } | null;
}

export interface ErrorEntry {
  id: string;
  source: 'server' | 'client';
  message: string;
  stack: string | null;
  path: string | null;
  userId: string | null;
  userAgent: string | null;
  createdAt: string;
}
