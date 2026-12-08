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
  | 'requests:manage';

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
  createdAt: string;
  author: PersonRef | null;
}

/* ---------- Ачык башкы бет (лендинг) ---------- */
export type PublicNewsCard = Pick<News, 'id' | 'title' | 'summary' | 'category' | 'imageUrl' | 'eventDate' | 'location' | 'createdAt'>;

export interface PublicNewsArticle extends PublicNewsCard {
  content: string;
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
  type: RequestType;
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

export interface VerifyResult {
  valid: boolean;
  id: string;
  type: RequestType;
  issuedAt: string;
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
