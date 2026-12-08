-- Жүктөлгөн сүрөттөр жана китептин мукабасы
ALTER TABLE "Book" ADD COLUMN "coverUrl" TEXT;

CREATE TABLE "Upload" (
    "id" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "data" BYTEA NOT NULL,
    "uploadedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Upload_pkey" PRIMARY KEY ("id")
);
