-- CreateEnum
CREATE TYPE "TradeSetup" AS ENUM ('BREAKOUT', 'TREND_FOLLOWING', 'REVERSAL', 'SUPPORT_RESISTANCE', 'GAP_UP_DOWN', 'NEWS_EVENT', 'RANGE_BOUND', 'SCALP', 'OPTION_BUYING', 'OPTION_SELLING', 'OTHER');

-- AlterTable: add the new "setup" column to trades
ALTER TABLE "trades" ADD COLUMN "setup" "TradeSetup";

-- CreateIndex
CREATE INDEX "trades_setup_idx" ON "trades"("setup");

-- AlterTable: change the default for new users going forward
ALTER TABLE "users" ALTER COLUMN "baseCurrency" SET DEFAULT 'INR';

-- Backfill: existing users who are still on the old implicit default ('USD')
-- get switched to INR too, since nobody has had a way to change this from
-- the UI yet — this is what was actually showing "$" instead of "₹" on the
-- dashboard/trade list/trade detail. If you've already set your own
-- baseCurrency deliberately (anything other than 'USD'), this leaves it
-- alone.
UPDATE "users" SET "baseCurrency" = 'INR' WHERE "baseCurrency" = 'USD';
