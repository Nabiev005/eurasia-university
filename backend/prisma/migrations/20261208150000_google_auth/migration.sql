-- Сырсөз менен кирүү алынып салынды: кирүү расмий Google аккаунт аркылуу гана.
ALTER TABLE "User" DROP COLUMN "passwordHash",
ADD COLUMN "googleId" TEXT,
ADD COLUMN "avatarUrl" TEXT,
ADD COLUMN "lastLoginAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "User_googleId_key" ON "User"("googleId");
