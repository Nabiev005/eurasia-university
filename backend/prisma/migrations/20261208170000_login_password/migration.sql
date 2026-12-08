-- Логин + сырсөз менен кирүү (Google'дон тышкары). Почта милдеттүү эмес болду.
ALTER TABLE "User" ALTER COLUMN "email" DROP NOT NULL,
ADD COLUMN "login" TEXT,
ADD COLUMN "passwordHash" TEXT;

CREATE UNIQUE INDEX "User_login_key" ON "User"("login");
