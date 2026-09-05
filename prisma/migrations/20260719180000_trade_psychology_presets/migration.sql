-- CreateEnum
CREATE TYPE "PreTradeMindset" AS ENUM ('CONFIDENT', 'CALM', 'ANXIOUS', 'FOMO', 'REVENGE', 'BORED', 'OVERCONFIDENT', 'TIRED', 'DISTRACTED');

-- CreateEnum
CREATE TYPE "InTradeMindset" AS ENUM ('FOLLOWED_PLAN', 'MOVED_STOP', 'EXITED_EARLY', 'EXITED_LATE', 'ADDED_TO_LOSER', 'HESITATED', 'OVERSIZED', 'STAYED_DISCIPLINED', 'PANICKED', 'DISTRACTED');

-- CreateEnum
CREATE TYPE "TradeMistake" AS ENUM ('NONE', 'NO_STOP_LOSS', 'IGNORED_STOP', 'OVERTRADED', 'CHASED_PRICE', 'AVERAGED_DOWN', 'IGNORED_PLAN', 'FOMO_ENTRY', 'REVENGE_TRADE', 'POOR_RR', 'OTHER');

-- AlterTable: preTradeMindset/inTradeMindset were added as freeform TEXT in
-- the previous migration; the trade form now uses fixed preset dropdowns
-- for them instead (mirrors how `setup`/TradeSetup already works), so
-- they're converted to enums here. Dropped and re-added rather than an
-- ALTER...USING cast, since these columns are brand new and not expected
-- to hold meaningful data yet. If you've already filled these in on real
-- trades, back up that text before running this migration.
ALTER TABLE "trades" DROP COLUMN "preTradeMindset";
ALTER TABLE "trades" DROP COLUMN "inTradeMindset";
ALTER TABLE "trades" ADD COLUMN "preTradeMindset" "PreTradeMindset";
ALTER TABLE "trades" ADD COLUMN "inTradeMindset" "InTradeMindset";

-- AlterTable: new columns for the "Mistake" preset dropdown and the
-- freeform psychology notes panel.
ALTER TABLE "trades" ADD COLUMN "primaryMistake" "TradeMistake";
ALTER TABLE "trades" ADD COLUMN "psychologyNotes" TEXT;
