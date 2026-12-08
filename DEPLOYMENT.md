# Деплой (Vercel + PostgreSQL)

Долбоор бир Vercel долбоору катары жайгаштырылат:

- `frontend/dist` — статикалык SPA;
- `api/index.ts` — Express тиркемесин иштеткен Vercel Function;
- `vercel.json` — `/api/*` → функция, калганы → `index.html`;
  build учурунда `prisma generate` + `prisma migrate deploy` + frontend build аткарылат (`npm run vercel-build`).

## 1. Маалымат базасы

Vercel Marketplace'тен PostgreSQL кошуңуз (мисалы, **Neon**) же каалаган башка PostgreSQL'ди колдонуңуз.

> **Маанилүү:** база UTF-8 локалы менен түзүлүшү керек (Neon'до демейки ушундай). `C` локалындагы
> базада кириллица боюнча регистрге көз карандысыз издөө (китепкана, колдонуучулар) иштебейт.

Serverless чөйрөдө **pooled** туташуу сабын колдонуңуз (Neon: `-pooler` хосту) жана аягына
`?sslmode=require&connection_limit=1` кошуңуз. Эгер миграциялар pooler аркылуу өтпөсө, build'ди
түз (unpooled) URL менен иштетиңиз.

## 2. Айлана-чөйрө өзгөрмөлөрү (Vercel → Settings → Environment Variables)

| Өзгөрмө | Мисал | Эскертүү |
|---|---|---|
| `DATABASE_URL` | `postgresql://…/eiu?sslmode=require` | милдеттүү |
| `JWT_SECRET` | `openssl rand -base64 48` | милдеттүү, ≥ 32 белги |
| `JWT_EXPIRES_IN` | `7d` | |
| `QR_SECRET` | `openssl rand -base64 32` | бош болсо JWT_SECRET колдонулат. **Өзгөртсөңүз, мурда берилген справкалар жараксыз болот** |
| `PUBLIC_APP_URL` | `https://portal.eiu.kg` | QR-коддогу шилтеме үчүн |
| `CORS_ORIGIN` | `https://portal.eiu.kg` | frontend жана API бир доменде болсо `*` да болот |
| `GOOGLE_CLIENT_ID` | `…apps.googleusercontent.com` | милдеттүү: Google аркылуу кирүү. Төмөндөгү 4-бөлүмдү караңыз |
| `ADMIN_EMAIL` | `ajbeknabiev90@gmail.com` | `db:seed` түзө турган негизги администратор |

Frontend үчүн `VITE_API_URL` керек эмес — демейки `/api` колдонулат.

Жергиликтүү `.env`'ди Vercel'ден алуу: `vercel env pull backend/.env`.

## 3. Деплой

```bash
npm i -g vercel
vercel link            # долбоорду байлоо (Root Directory: репозиторийдин тамыры)
vercel                 # preview
vercel --prod          # өндүрүш
```

Же GitHub репозиторийин Vercel'ге туташтырыңуз — ар бир push автоматтык деплой болот.
Build Settings: Framework — **Other**; калганы `vercel.json`'дон алынат.

## 4. Биринчи администратор

Кирүү расмий Google аккаунт аркылуу гана. Алгач Google Client ID түзүңүз:

1. https://console.cloud.google.com → жаңы долбоор (мисалы, `eiu-portal`).
2. **APIs & Services → OAuth consent screen**: User type — *External*, тиркеменин аты, колдоо почтасы.
   Scopes кошуунун кереги жок (email, profile, openid демейки). Аягында **Publish app** басыңыз —
   болбосо «Testing» режиминде test users'тен башкасы кире албайт.
3. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   **Authorized JavaScript origins**: `http://localhost:5173` жана `https://<сиздин-домен>`.
   Redirect URI керек эмес.
4. Client ID'ни `GOOGLE_CLIENT_ID` катары `backend/.env`'ге жана Vercel'дин Environment Variables'ына кошуңуз.

Андан кийин негизги администраторду түзүңүз (башка маалыматка тийбейт):

```bash
DATABASE_URL="<өндүрүштүк URL>" npm run db:seed -w backend
# же башка почта менен:
DATABASE_URL="<өндүрүштүк URL>" npm run create-admin -w backend -- --email someone@gmail.com --first Аты --last Фамилиясы
```

Андан кийин порталга кирип, «Башкаруу» бөлүмүнөн факультеттерди, группаларды, предметтерди жана колдонуучуларды кошуңуз.

## 5. Резервдик көчүрмөлөр

`.github/workflows/db-backup.yml` күн сайын 02:00 UTC'де `pg_dump` жасап, натыйжаны GitHub Actions
артефакты катары 30 күн сактайт. Иштетүү үчүн:

1. GitHub → Settings → Secrets and variables → Actions → `DATABASE_URL` (түз, pooler эмес URL).
2. Actions → *Database backup* → **Run workflow** менен текшериңиз.

Кол менен: `npm run db:backup -w backend` (жергиликтүү `pg_dump` ≥ сервердин версиясы керек).

Калыбына келтирүү:

```bash
gunzip -c eiu-portal-YYYYMMDD-HHMMSS.sql.gz | psql "$DATABASE_URL"
```

## 6. Схеманы өзгөртүү

```bash
# 1) backend/prisma/schema.prisma'ны өзгөртүңүз
npm run db:migrate -- --name <өзгөртүүнүн_аты>   # жергиликтүү базада миграция түзөт
# 2) migrations/ папкасын commit кылыңыз — Vercel build'и аны өзү колдонот
```

## Эскертүүлөр

- **Rate limit** эс тутумда сакталат: Vercel'де ар бир функция нускасынын өз эсептегичи болот.
  Катуураак коргоо үчүн Vercel Firewall'дагы rate limiting эрежелерин же Redis store'ду колдонуңуз.
- Prisma кардары `rhel-openssl-3.0.x` үчүн да түзүлөт (`binaryTargets`), бул Vercel Functions'ко керек.
- Функциянын максималдуу узактыгы `vercel.json`'до 30 сек.
