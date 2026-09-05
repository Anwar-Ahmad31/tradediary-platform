-- AlterTable: per-trade psychology fields, captured on the trade form
-- itself (separate from the daily psychology_entries journal).
ALTER TABLE "trades" ADD COLUMN "preTradeMindset" TEXT;
ALTER TABLE "trades" ADD COLUMN "inTradeMindset" TEXT;
