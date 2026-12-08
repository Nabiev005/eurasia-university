# ЕАУ Портал — Евразия эл аралык университетинин LMS жана студенттик кабинети

Расписание, модулдук баалар жана GPA, окуу материалдары, катышуу журналы, электрондук китепкана,
QR-код менен текшерилүүчү онлайн справкалар, жаңылыктар жана башкаруу панели.

| Бөлүк | Технологиялар |
|---|---|
| Backend | Node.js, Express 5, TypeScript, Prisma 6, PostgreSQL, Zod, JWT |
| Frontend | React 18, TypeScript, Vite, React Router, Recharts, lucide-react, i18next (ky/ru) |
| Стиль | Таза CSS: `tokens.css` + ар бир компоненттин өз `.css` файлы (Tailwind жок) |
| Деплой | Vercel (бир долбоор: статикалык frontend + `/api` функциясы) |

## Тез баштоо (жергиликтүү)

Талаптар: Node.js ≥ 22, PostgreSQL ≥ 15 (же Docker).

```bash
npm install                                  # бардык workspace'тер
docker compose up -d                         # PostgreSQL (каалоо боюнча)
cp backend/.env.example backend/.env         # DATABASE_URL, JWT_SECRET, GOOGLE_CLIENT_ID
npm run db:migrate                           # миграцияларды колдонуу
npm run db:seed                              # негизги администратор (ADMIN_EMAIL)
npm run dev:backend                          # http://localhost:4000/api
npm run dev:frontend                         # http://localhost:5173 (Vite /api'ни backend'ке proxy кылат)
```

### Кирүү

Өз алдынча катталуу жок: колдонуучуларды администратор «Башкаруу → Колдонуучулар» бөлүмүндө кошот.
Ар бир колдонуучуга **логин + сырсөз** жана/же **Google почтасы** берилет:

- логин + сырсөз — кирүү барагындагы форма аркылуу (сырсөз bcrypt менен сакталат, колдонуучу аны «🔑» баскычы менен өзгөртө алат);
- Google почтасы — «Google аркылуу кирүү» баскычы (биринчи кирүүдө Google аккаунт байланат).

Студентке студенттик билеттин номери милдеттүү.

Негизги администратор: `ajbeknabiev90@gmail.com` (`ADMIN_EMAIL` менен өзгөртүлөт).

## Долбоордун түзүлүшү

```text
EIU-Portal/
├── api/index.ts           Vercel Function → Express тиркемеси
├── backend/
│   ├── prisma/            schema.prisma, migrations/, seed.ts
│   ├── scripts/           backup-db.sh
│   └── src/
│       ├── config/        env.ts (Zod менен текшерилет), permissions.ts (ролдор → уруксаттар)
│       ├── routes/        index.ts — бардык маршруттар /api астында
│       ├── controllers/   → services/ → validators/ (Zod)
│       ├── middleware/    auth, requireRole (requirePermission), rateLimit, errorHandler
│       ├── i18n/          ката билдирүүлөрү (ky/ru)
│       └── utils/         gpaCalculator, jwt, qrVerify, password
├── frontend/src/
│   ├── pages/             Auth, Dashboard, Schedule, Grades, Courses, Attendance,
│   │                      Library, Requests (+ ачык Verify), News, Admin, NotFound
│   ├── components/ui/     KpiCard, Modal, Drawer, Badge, Skeleton, EmptyState, Toast
│   ├── components/layout/ AppLayout (sidebar + topbar), navigation.ts
│   ├── services/          api.ts (axios), types.ts
│   ├── hooks/             useAuth, usePermissions, useToast, useApi
│   ├── i18n/locales/      ky.json (баштапкы), ru.json
│   └── styles/            tokens.css, global.css, components.css
├── .github/workflows/db-backup.yml
├── vercel.json
└── DEPLOYMENT.md
```

## Ролдор жана уруксаттар

Уруксаттар бир жерде гана аныкталат — [backend/src/config/permissions.ts](backend/src/config/permissions.ts).
Сервер аларды `/api/auth/me` аркылуу кайтарат, фронтенд `usePermissions().can(...)` менен менюну жана баскычтарды көрсөтөт.

| | Студент | Окутуучу | Декан | Админ |
|---|:-:|:-:|:-:|:-:|
| Өз бааларын / катышуусун көрүү | ✓ | | | |
| Баа коюу, катышуу белгилөө (өз предметтери) | | ✓ | | ✓ |
| Окуу материалдарын кошуу (өз предметтери) | | ✓ | ✓ | ✓ |
| Справка суроо | ✓ | | | |
| Справкаларды бекитүү | | | ✓ | ✓ |
| Расписание, группалар, предметтер | | | ✓ | ✓ |
| Жаңылыктар | | | ✓ | ✓ |
| Факультеттер, колдонуучулар, китепкана | | | көрүү | ✓ |

## Баалоо системасы

1-модуль (30) + 2-модуль (30) + экзамен (40) = 100 балл. Өтүү чеги — 61.

| Баа | Балл | GPA |
|---|---|---|
| A | 87–100 | 4.00 |
| B | 80–86 | 3.33 |
| C | 74–79 | 3.00 |
| D | 68–73 | 2.33 |
| E | 61–67 | 2.00 |
| F | 0–60 | 0 |

GPA кредиттерге салмакталып эсептелет ([gpaCalculator.ts](backend/src/utils/gpaCalculator.ts)).

## Справкаларды QR аркылуу текшерүү

Декан справканы бекиткенде `<id>.<HMAC-SHA256 кол тамга>` коду түзүлөт. QR-код
`PUBLIC_APP_URL/verify/<код>` барагына алып барат — ал ачык (кирүүсүз) жана справканын
чыныгы экенин, студенттин аты-жөнүн, группасын жана берилген күнүн көрсөтөт.
Жасалма же четке кагылган справка жараксыз деп көрсөтүлөт.

## API (кыскача)

Бардык маршруттар `/api` астында. Ачык: `GET /health`, `POST /auth/login`, `GET /requests/verify/:code`.
Калгандары `Authorization: Bearer <token>` талап кылат. Ката билдирүүлөрүнүн тили `X-Lang`
же `Accept-Language` башынан аныкталат (`ky` демейки, `ru`).

`auth` · `dashboard` · `users` · `faculties` · `groups` · `courses` (+ `materials`) · `schedule` ·
`grades` (`/my`, `PUT /`) · `attendance` (`/my`, `POST /bulk`) · `library` · `news` · `requests`

## Скрипттер

| Буйрук | Эмне кылат |
|---|---|
| `npm run build` | backend (tsc) + frontend (vite) |
| `npm run typecheck` | эки бөлүктү тең тип текшерүү |
| `npm run db:migrate` | жаңы миграция түзүү/колдонуу (dev) |
| `npm run db:deploy -w backend` | миграцияларды өндүрүштө колдонуу |
| `npm run create-admin -w backend -- --email … --first … --last …` | Google почтасы боюнча администратор кошуу |
| `npm run db:backup -w backend` | `pg_dump` → `backend/backups/*.sql.gz` |

Деплой боюнча толук нуска — [DEPLOYMENT.md](DEPLOYMENT.md).
