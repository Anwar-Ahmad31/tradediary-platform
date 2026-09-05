-- CreateTable
CREATE TABLE "psychology_entries" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "moodRating" INTEGER NOT NULL,
    "energyLevel" INTEGER NOT NULL,
    "disciplineScore" INTEGER NOT NULL,
    "sleepHours" DECIMAL(4,1),
    "preMarketNotes" TEXT,
    "reflection" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "psychology_entries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex: one entry per user per day
CREATE UNIQUE INDEX "psychology_entries_userId_date_key" ON "psychology_entries"("userId", "date");

-- CreateIndex: fast range lookups for the Psychology page's date-range selector
CREATE INDEX "psychology_entries_userId_date_idx" ON "psychology_entries"("userId", "date");

-- AddForeignKey
ALTER TABLE "psychology_entries" ADD CONSTRAINT "psychology_entries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
