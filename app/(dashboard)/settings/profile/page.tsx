export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { ProfileForm } from "@/components/settings/profile-form";

export const metadata = {
  title: "Profile — Settings — TradeDiary",
};

export default async function ProfileSettingsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;

  const [user, tradeCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { baseCurrency: true, startingBalance: true, timezone: true },
    }),
    prisma.trade.count({ where: { userId } }),
  ]);

  return (
    <div className="max-w-lg space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Profile</h1>
        <p className="text-sm text-text-secondary">
          Currency, starting balance, and timezone.
        </p>
      </div>

      <div className="rounded-card border border-border bg-surface p-6">
        <ProfileForm
          initialBaseCurrency={user?.baseCurrency ?? "INR"}
          initialStartingBalance={user ? Number(user.startingBalance) : 0}
          initialTimezone={user?.timezone ?? "UTC"}
          currencyLocked={tradeCount > 0}
        />
      </div>
    </div>
  );
}
