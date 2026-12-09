# ЕАУ Портал — Claude үчүн долбоордун эскертмеси

Евразия эл аралык университетинин (ЕАУ) студенттик порталы: ачык лендинг + кабинеттер
(студент, окутуучу, декан, админ). Колдонуучу менен **кыргызча** сүйлөш (интерфейс: ky демейки + ru).

- Репо: https://github.com/Nabiev005/eurasia-university (private, `main` бутагы)
- Өндүрүш: **https://www.emulms.online** (негизги домен) — Vercel, ар бир push → автоматтык deploy.
  Vercel'дин дареги: https://eurasia-university-gamma.vercel.app
- База: Neon Postgres (`eiu-portal` долбоору, Frankfurt). Жергиликтүү dev да ошол эле базага туташат —
  тесттерде жасалган маалыматты милдеттүү түрдө тазала.
- Негизги админ: `ajbeknabiev90@gmail.com` (Айбек Набиев), Google аркылуу кирет.

## Стек жана түзүлүш

Monorepo (npm workspaces):

- `backend/` — Express 5 + Prisma 6 + Zod. `src/{config,controllers,services,validators,middleware,routes,i18n,utils}`.
  Ар бир маршрут `authenticate` + `can('<permission>')` аркылуу өтөт (`config/permissions.ts`).
  Каталар `AppError(status, 'CODE')` → `i18n/{ky,ru}.ts` котормолору (жаңы код кошсоң, экөөнө тең кош).
- `frontend/` — React 18 + Vite + react-router 6 + i18next. **Tailwind жок**: ар бир компоненттин өз `.css` файлы,
  токендер `src/styles/tokens.css` (түстөр: #FFFFFF/#F4F8FD фон, #1E88E5/#0284C7 негизги, hover #0369A1).
  Котормолор: `src/i18n/locales/{ky,ru}.json` — ар дайым экөөнө тең кош.
- `api/index.ts` — Vercel Function, Express тиркемесин экспорттойт. `vercel.json`: `/api/*` → функция, калганы SPA.
- Анимациялар: `styles/animations.css` (keyframes, fill-mode `backwards` — hover'ду бөгөттөбөйт),
  `hooks/useReveal.ts` (`.reveal` / `.reveal-group` → `.is-visible`).
- CSS тартиби: `components.css` компоненттердин CSS'инен кийин жүктөлөт — бирдей специфичностто
  `.btn` сыяктуу эрежелер басып кетет, ошондуктан тагыраак селектор колдон.

## Кирүү (аутентификация)

Өз алдынча катталуу ЖОК. Колдонуучуларды админ «Башкаруу → Колдонуучулар» бөлүмүндө кошот. Эки жол:

1. **Логин + сырсөз** (`POST /api/auth/login`): админ логин (a-z0-9._-, 3–40, кичине тамга) жана сырсөз (≥8) берет;
   bcrypt хеш. Колдонуучу 🔑 баскычы менен өзү өзгөртө алат (`/auth/change-password`).
2. **Google** (`POST /api/auth/google`): Google Identity Services баскычы → ID-токен серверде
   `google-auth-library` менен текшерилет. Почта базада болушу керек; биринчи кирүүдө `googleId` байланат,
   кийин башка Google аккаунт ошол почта менен кире албайт. Почта алмашса байланыш үзүлөт.

User: `email?` (Google үчүн) жана/же `login?` — жок дегенде бирөө милдеттүү. Студентке `studentId`
(**студенттик билеттин №**, уникалдуу, чоң тамгага айланат) милдеттүү. Админ өзүнүн ролун түшүрө/бөгөттөй албайт.
`GOOGLE_CLIENT_ID` фронтендге `GET /api/public/config` аркылуу берилет (купуя эмес).

Google Cloud: долбоор `learned-surge-483118-s1` → Google Auth Platform → Clients → «EIU Portal Web».
Authorized JavaScript origins: `http://localhost:5173`, `https://www.emulms.online`, `https://emulms.online`,
`https://eurasia-university-gamma.vercel.app`.
Жаңы домен кошулса, ал жерге да кошуу керек (`origin_mismatch` катасы).

## Негизги мүмкүнчүлүктөр

- Ачык барактар: `/` лендинг (hero, статистика, иш-чаралар, жаңылыктар, факультеттер, кызматтар, байланыш),
  `/updates`, `/updates/:id`. API: `/api/public/{home,news,news/:id,config}` (кэш 60 сек).
  Байланыш маалыматы `frontend/src/config/site.ts` — колдонуучу азырынча толтура элек (бош талаалар жашырылат).
- Кабинет: `/dashboard`, `/news`, `/schedule`, `/grades`, `/courses`, `/attendance`, `/library`, `/requests`
  (QR менен текшерилүүчү справкалар, `/verify/:code`), `/admin`.
- Жаңылыктар: категориялар general/academic/events/sport/science; `events` үчүн `eventDate` + `location`.
- **Сүрөт жүктөө**: `components/ui/ImageUpload.tsx` браузерде WebP/JPEG'ке кысат (max 1600px) →
  `POST /api/uploads` (raw body, ≤3 МБ, news:manage же library:manage). Түрү байттар боюнча текшерилет.
  `Upload` таблицасында (bytea) сакталат, `GET /api/uploads/:id` (immutable кэш). Алмашкан/өчкөн жаңылыктын
  же китептин сүрөтү автоматтык тазаланат. `imageRef` валидатору: https шилтеме же `/api/uploads/<id>`.
  PDF жүктөө жок (Vercel 4.5 МБ чеги) — китептер үчүн тышкы шилтеме.
- **Жаңылыктар (кошумча)**: түзөтүү, галерея (`images[]`, `GalleryUpload`/`Gallery`), эң өйдөгө бекитүү (`pinned`),
  пландалган жарыялоо (`publishAt` — `createdAt` ошол убакытка коюлат; көрүнүү шарты `visibleNews()`),
  текстти форматтоо: `components/ui/RichText.tsx` (HTML жок, `**калың**`, `## аталыш`, `- тизме`, `[шилтеме](url)`) +
  `TextFormatBar`. Кабинетте `/news?open=<id>` жаңылыкты дароо ачат.
- **Билдирүүлөр 🔔** (`Notification`): жаңы баа (окулбаганы алмаштырылат), справканын абалы, жаңы справка (админ/декан),
  жаңы жаңылык (баарына; пландалганы `createdAt` келгенде көрүнөт), абитуриенттин арызы. Фронтенд ар 60 сек сурайт.
- **Excel'ден импорт**: `POST /users/bulk` (≤200 сап, `dryRun`; ката болсо эч ким кошулбайт), логин — билеттен же
  транслит, сырсөз кокус; фронтенд 50дөн бөлүп жөнөтөт (Vercel `maxDuration` 60). Логин-сырсөз карточкаларын басып
  чыгаруу: `utils/printCredentials.ts`. Админ сырсөздү жаңылай алат (`/users/:id/reset-password`).
- **2FA (TOTP)**: `utils/totp.ts` (RFC 6238, өз ишке ашыруу). Кирүүдө `{ mfaRequired, mfaToken }` (5 мүн.) →
  `POST /auth/2fa`. Ачкыч базада ачык сакталат (JWT_SECRET алмашса бузулбасын). Телефон жоголсо: админ
  «Колдонуучулар»дан өчүрөт же `npm run reset-2fa -w backend -- --login <логин/почта>`.
- **Справкалар — шаблондор, кол жана мөөр**: `CertificateTemplate` (базада, деканат «Шаблондор» терезесинен
  кошот/оңдойт; колдонулган шаблон өчүрүлбөй жашырылат). Белгилер `{аты_жөнү} {факультет} {курс} {группа}
  {студ_билет} {максаты} {окуу_жылы} {күнү}` — `requests.service.ts → renderTemplate` жана фронтенддеги
  `TemplatesModal.tsx → PLACEHOLDERS` бирдей болушу керек. Декан/админ «Кол жана мөөр» терезесинен колунун жана
  мөөрдүн сүрөтүн жүктөйт (`User.signatureUrl/stampUrl/position`; ак фон браузерде тунук кылынат —
  `utils/image.ts → prepareSignatureImage`). Бекитүүдө (`SIGNER_NOT_READY` — кол/мөөр жок болсо) текст, кол коюучу
  жана сүрөттөр `CertificateRequest`'ке көчүрүлөт: шаблон же кол кийин алмашса да берилген справка өзгөрбөйт.
  Эски суроо-талаптарда `type` (enum) гана бар — `requestTitle()` экөөнү тең көрсөтөт.
  `sweepOrphans` кол/мөөр файлдарын (User жана CertificateRequest) өчүрбөйт.
- **Абитуриенттер**: ачык `/admissions` барагы + форма (`POST /public/applications`, саатына 5, `website` — бот тузагы),
  админде «Арыздар» өтмөгү. **Факультеттин ачык барагы** `/faculties/:id` (sitemap'те бар).
- **Аналитика** `/analytics` (`analytics:view`: админ, декан — декан өз факультети менен): группалар боюнча GPA,
  катышуу, тобокелдеги студенттер (GPA<2, катышуу<70% (≥5 жазуу), өтпөгөн предмет).
- **Журнал** (`AuditLog`, `middleware/audit.ts`): бардык POST/PATCH/PUT/DELETE (денеси жазылбайт).
  **Каталар** (`ErrorLog`): сервердин 500 каталары + браузердин каталары (`utils/monitoring.ts` →
  `POST /public/client-errors`). Админде «Журнал» жана «Каталар» өтмөктөрү (`system:manage`).
  Фондо жазуу `utils/background.ts` (`@vercel/functions` waitUntil).
- **Колдонулбаган сүрөттөр** 1 күндөн кийин автоматтык тазаланат (`uploadsService.sweepOrphans`, жүктөөдөн кийин,
  саатына бир жолу) же «Каталар → Керексиз файлдарды тазалоо».
- **PWA**: `public/manifest.webmanifest`, `public/sw.js` (кабык + расписание/профиль интернетсиз), иконкалар
  `icon-192/512`, `icon-maskable-512`, `apple-touch-icon`. SW өндүрүштө гана катталат; чыкканда API кэши тазаланат.
  `sw.js` өзгөрсө `VERSION`'ду көтөр.
- Логотип: `frontend/public/logo.png` (`components/ui/Logo.tsx`, жүктөлбөсө GraduationCap иконкасы).

## Иштетүү жана буйруктар

```bash
npm run dev:backend         # http://localhost:4000/api  (tsx watch)
npm run dev:frontend        # http://localhost:5173 (Vite /api'ни proxy кылат)
npm run typecheck           # эки бөлүк
npm run build -w frontend
npm run db:deploy -w backend          # миграцияларды колдонуу
npm run db:seed -w backend            # негизги админди түзөт (ADMIN_EMAIL), башка маалыматка тийбейт
npm run create-admin -w backend -- --email x@gmail.com --first Аты --last Фамилиясы
```

- Колдонуучунун `npm run dev:backend` процесси дайыма иштеп турат: аны өлтүрбө. `.env` өзгөргөндө
  `backend/src/server.ts` файлына `touch` кылсаң tsx watch кайра жүктөлөт.
- `prisma generate` иштеп жаткан backend query engine DLL'ин кармап тургандыктан EPERM берет —
  бирок TS/JS клиент баары бир жаңыланат; бул нормалдуу.
- Миграцияларды кол менен жаз (`backend/prisma/migrations/<timestamp>_<name>/migration.sql`), андан кийин
  `prisma migrate deploy` жана `prisma migrate diff --from-schema-datasource ... --to-schema-datamodel ...`
  менен айырма жок экенин текшер.
- Текшерүү үчүн экинчи нуска: `PORT=4100 npx tsx src/server.ts` (backend) жана
  `VITE_PROXY_TARGET=http://localhost:4100 npx vite --port 5174` (frontend) — колдонуучунун 4000/5173 портторуна тийбейт.
  UI'ни headless Chrome + DevTools протоколу менен скриншот алып текшерсе болот.
- Тесттер: убактылуу скрипттер `backend/scripts/tmp/*.ts` (tsx менен), иштетип бүткөн соң өчүрүлөт;
  тест колдонуучулары `zz` префикси менен түзүлүп, аягында тазаланат.

## Айлана-чөйрө өзгөрмөлөрү (`backend/.env`, git'ке кирбейт)

`DATABASE_URL` (Neon, түз URL), `JWT_SECRET`, `QR_SECRET` (кокус түзүлгөн), `JWT_EXPIRES_IN`, `PORT`,
`NODE_ENV`, `CORS_ORIGIN`, `PUBLIC_APP_URL`, `GOOGLE_CLIENT_ID`. Үлгү: `backend/.env.example`.

Vercel'де: `NODE_ENV=production`, `CORS_ORIGIN=*`, `PUBLIC_APP_URL=https://www.emulms.online`
(`PUBLIC_` префикстүү өзгөрмө **Config** түрүндө болушу керек, Secret болбойт). `vercel.json` install буйругу
`npm install --include=dev` — NODE_ENV=production болсо да build куралдары орнотулсун.
Build: `npm run vercel-build` (prisma generate → migrate deploy → frontend build), output `frontend/dist`.

## Коопсуздук эрежелери

- `.env` мазмунун, Neon сырсөзүн, JWT/QR ачкычтарын, Google Client secret'ти чатка чыгарба, git'ке кошпо.
  Коммиттен мурун staged файлдарды `neon.tech|npg_|GOCSPX` боюнча текшер.
- Колдонуучунун машинасында системалык кызматтарды текшерген буйруктарды керексиз иштетпе.
- Git: коммит/push колдонуучу сураганда; коммиттин аягына `Co-Authored-By` сабы.

## SEO / Google

- `frontend/index.html`: `google-site-verification` meta (Search Console), canonical, Open Graph тегдери.
- `frontend/public/robots.txt` — кабинеттин барактары жабык, sitemap көрсөтүлгөн.
- `/sitemap.xml` — backend түзөт (`publicService.sitemap`, базалык дарек `PUBLIC_APP_URL`):
  `/`, `/updates` жана жарыяланган жаңылыктар. `vercel.json` аны `/api` функциясына багыттайт.

## Белгилүү көйгөйлөр / тарых

- Колдонуучунун Windows сааты UTC+3 убакыт алкагында кол менен жылдырылган болчу → Google токендери
  «мөөнөтү бүткөн» болуп 401 берген. Google кирүү ката берсе, backend логундагы
  `[auth] Google token rejected:` сабын жана системалык саатты текшер.
- Демо маалыматтар (seed) толук өчүрүлгөн; база чыныгы маалымат менен толтурулат.
- Базанын камдык көчүрмөсү: `.github/workflows/db-backup.yml` күн сайын (GitHub'да `DATABASE_URL` secret керек).
- Абитуриенттер барагындагы документтердин тизмеси жалпы үлгү — университеттин чыныгы талаптары менен текшерилиши керек
  (`admissions.*` котормолору).
