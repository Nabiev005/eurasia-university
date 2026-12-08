-- Жаңылыктарга иш-чара талаалары: өткөрүлүүчү күн жана жер.
ALTER TABLE "News" ADD COLUMN     "eventDate" TIMESTAMP(3),
ADD COLUMN     "location" TEXT;

-- CreateIndex
CREATE INDEX "News_published_eventDate_idx" ON "News"("published", "eventDate");