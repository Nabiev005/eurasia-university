-- Справка шаблондору, декандын колу жана мөөрү.

CREATE TABLE "CertificateTemplate" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "heading" TEXT NOT NULL DEFAULT 'СПРАВКА',
    "body" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CertificateTemplate_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "User"
    ADD COLUMN "position" TEXT,
    ADD COLUMN "signatureUrl" TEXT,
    ADD COLUMN "stampUrl" TEXT;

ALTER TABLE "CertificateRequest"
    ALTER COLUMN "type" DROP NOT NULL,
    ADD COLUMN "templateId" TEXT,
    ADD COLUMN "title" TEXT,
    ADD COLUMN "heading" TEXT,
    ADD COLUMN "body" TEXT,
    ADD COLUMN "signerName" TEXT,
    ADD COLUMN "signerPosition" TEXT,
    ADD COLUMN "signatureUrl" TEXT,
    ADD COLUMN "stampUrl" TEXT;

ALTER TABLE "CertificateRequest" ADD CONSTRAINT "CertificateRequest_templateId_fkey"
    FOREIGN KEY ("templateId") REFERENCES "CertificateTemplate"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "CertificateRequest_templateId_idx" ON "CertificateRequest"("templateId");

-- Баштапкы шаблондор ({...} — студенттин маалыматы менен алмаштырылат).
INSERT INTO "CertificateTemplate" ("id", "title", "heading", "body", "sortOrder") VALUES
('ctplstudy0000000000000001', 'Окуу жайынан справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында {окуу_жылы} окуу жылында күндүзгү окуу формасында билим алып жаткандыгын тастыктайт.

Студенттик билет №: {студ_билет}.

Справка {максаты} берилди.', 10),
('ctplmilitary000000000001', 'Аскердик каттоо үчүн справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында күндүзгү окуу формасында билим алып жаткандыгын тастыктайт.

Студенттик билет №: {студ_билет}.

Справка аскердик каттоо жана чакыруу боюнча райондук (шаардык) аскер комиссариатына көрсөтүү үчүн берилди.', 20),
('ctplscholarship000000001', 'Стипендия жөнүндө справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасынын студенти экендигин жана {окуу_жылы} окуу жылында стипендия алгандыгын тастыктайт.

Справка {максаты} берилди.', 30),
('ctpltranscript0000000001', 'Академиялык көчүрмө (транскрипт)', 'АКАДЕМИЯЛЫК КӨЧҮРМӨ',
 '{аты_жөнү}, Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасынын студенти (студенттик билет № {студ_билет}).

Справка {максаты} берилди.', 40),
('ctplsocial00000000000001', 'Социалдык фонд үчүн справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында {окуу_жылы} окуу жылында күндүзгү окуу формасында билим алып жаткандыгын тастыктайт.

Справка Кыргыз Республикасынын Социалдык фондуна көрсөтүү үчүн берилди.', 50),
('ctplwork000000000000001', 'Ата-энесинин иш ордуна справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында күндүзгү окуу формасында билим алып жаткандыгын тастыктайт.

Справка ата-энесинин иш ордуна көрсөтүү үчүн берилди.', 60),
('ctpldormitory00000000001', 'Жатакана үчүн справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында {окуу_жылы} окуу жылында билим алып жаткандыгын тастыктайт.

Справка жатаканага жайгашуу үчүн берилди.', 70),
('ctplvisa0000000000000001', 'Элчилик (виза) үчүн справка', 'СПРАВКА',
 'Бул справка {аты_жөнү} чын эле Евразия эл аралык университетинин {факультет} {курс}-курсунун {группа} группасында {окуу_жылы} окуу жылында күндүзгү окуу формасында билим алып жаткандыгын тастыктайт.

Студенттик билет №: {студ_билет}.

Справка {максаты} берилди.', 80);

-- Эски суроо-талаптарды шаблондорго байлайбыз (аталышы сакталат).
UPDATE "CertificateRequest" r SET "templateId" = t."id", "title" = t."title"
FROM "CertificateTemplate" t
WHERE t."id" = CASE r."type"
    WHEN 'STUDY_CERTIFICATE' THEN 'ctplstudy0000000000000001'
    WHEN 'MILITARY_CERTIFICATE' THEN 'ctplmilitary000000000001'
    WHEN 'SCHOLARSHIP_CERTIFICATE' THEN 'ctplscholarship000000001'
    WHEN 'ACADEMIC_TRANSCRIPT' THEN 'ctpltranscript0000000001'
END;
