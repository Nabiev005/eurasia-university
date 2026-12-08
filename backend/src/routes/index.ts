import express, { Router } from 'express';
import { attendanceController } from '../controllers/attendance.controller';
import { authController } from '../controllers/auth.controller';
import { coursesController } from '../controllers/courses.controller';
import { dashboardController } from '../controllers/dashboard.controller';
import { facultiesController } from '../controllers/faculties.controller';
import { gradesController } from '../controllers/grades.controller';
import { groupsController } from '../controllers/groups.controller';
import { libraryController } from '../controllers/library.controller';
import { newsController } from '../controllers/news.controller';
import { publicController } from '../controllers/public.controller';
import { requestsController } from '../controllers/requests.controller';
import { scheduleController } from '../controllers/schedule.controller';
import { uploadsController } from '../controllers/uploads.controller';
import { usersController } from '../controllers/users.controller';
import { authenticate } from '../middleware/auth';
import { MAX_UPLOAD_BYTES } from '../services/uploads.service';
import { loginLimiter } from '../middleware/rateLimit';
import { requirePermission as can } from '../middleware/requireRole';

/**
 * Бардык маршруттар /api астында туташтырылат (app.ts).
 * Ар бир корголгон маршрут authenticate + requirePermission аркылуу өтөт.
 */
const router = Router();

/* ---------- Ачык маршруттар ---------- */
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});
router.post('/auth/login', loginLimiter, authController.login);
router.post('/auth/google', loginLimiter, authController.google);
router.get('/requests/verify/:code', requestsController.verify);

// Башкы бет (лендинг): жарыяланган жаңылыктар, иш-чаралар, статистика
router.get('/public/config', publicController.config);
router.get('/uploads/:id', uploadsController.get);
router.get('/public/home', publicController.home);
router.get('/public/news', publicController.listNews);
router.get('/public/news/:id', publicController.getNews);

/* ---------- Корголгон маршруттар ---------- */
router.use(authenticate);

// auth
router.get('/auth/me', authController.me);
router.post('/auth/change-password', authController.changePassword);

// dashboard
router.get('/dashboard', can('dashboard:view'), dashboardController.get);

// users
router.get('/users', can('users:read'), usersController.list);
router.post('/users', can('users:manage'), usersController.create);
router.patch('/users/:id', can('users:manage'), usersController.update);
router.delete('/users/:id', can('users:manage'), usersController.remove);

// faculties
router.get('/faculties', can('faculties:read'), facultiesController.list);
router.get('/faculties/:id', can('faculties:read'), facultiesController.get);
router.post('/faculties', can('faculties:manage'), facultiesController.create);
router.patch('/faculties/:id', can('faculties:manage'), facultiesController.update);
router.delete('/faculties/:id', can('faculties:manage'), facultiesController.remove);

// groups
router.get('/groups', can('groups:read'), groupsController.list);
router.get('/groups/:id/students', can('groups:read'), groupsController.students);
router.post('/groups', can('groups:manage'), groupsController.create);
router.patch('/groups/:id', can('groups:manage'), groupsController.update);
router.delete('/groups/:id', can('groups:manage'), groupsController.remove);

// courses (предметтер жана окуу материалдары)
router.get('/courses', can('courses:read'), coursesController.list);
router.get('/courses/:id', can('courses:read'), coursesController.get);
router.post('/courses', can('groups:manage'), coursesController.create);
router.patch('/courses/:id', can('groups:manage'), coursesController.update);
router.delete('/courses/:id', can('groups:manage'), coursesController.remove);
router.post('/courses/:id/materials', can('courses:manage'), coursesController.addMaterial);
router.delete('/courses/:id/materials/:materialId', can('courses:manage'), coursesController.removeMaterial);

// schedule
router.get('/schedule', can('schedule:read'), scheduleController.list);
router.post('/schedule', can('schedule:manage'), scheduleController.create);
router.patch('/schedule/:id', can('schedule:manage'), scheduleController.update);
router.delete('/schedule/:id', can('schedule:manage'), scheduleController.remove);

// grades
router.get('/grades/my', can('grades:read_own'), gradesController.my);
router.get('/grades', can('grades:read_all'), gradesController.list);
router.put('/grades', can('grades:manage'), gradesController.upsert);

// attendance
router.get('/attendance/my', can('attendance:read_own'), attendanceController.my);
router.get('/attendance', can('attendance:read_all'), attendanceController.list);
router.post('/attendance/bulk', can('attendance:manage'), attendanceController.bulk);

// uploads (сүрөттөр): жаңылык же китепкана башкара алгандар гана
router.post(
  '/uploads',
  can('news:manage', 'library:manage'),
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: MAX_UPLOAD_BYTES }),
  uploadsController.create,
);

// library
router.get('/library', can('library:read'), libraryController.list);
router.post('/library', can('library:manage'), libraryController.create);
router.patch('/library/:id', can('library:manage'), libraryController.update);
router.delete('/library/:id', can('library:manage'), libraryController.remove);

// news
router.get('/news', can('news:read'), newsController.list);
router.get('/news/:id', can('news:read'), newsController.get);
router.post('/news', can('news:manage'), newsController.create);
router.patch('/news/:id', can('news:manage'), newsController.update);
router.delete('/news/:id', can('news:manage'), newsController.remove);

// requests (онлайн справкалар)
router.get('/requests/my', can('requests:read_own'), requestsController.my);
router.post('/requests', can('requests:create'), requestsController.create);
router.get('/requests', can('requests:manage'), requestsController.list);
router.patch('/requests/:id', can('requests:manage'), requestsController.review);

export default router;
