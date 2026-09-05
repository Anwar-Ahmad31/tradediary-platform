import { prisma } from "@/lib/prisma";

/**
 * Fetches the logged-in user's display currency (`User.baseCurrency`,
 * defaults to "INR" — see prisma/schema.prisma). Used everywhere a P&L or
 * price is rendered, so the app shows ₹ instead of a hardcoded $.
 */
export async function getUserCurrency(userId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { baseCurrency: true },
  });
  return user?.baseCurrency ?? "INR";
}

export interface UserProfile {
  name: string;
  timezone: string;
}

/** Name + timezone for the dashboard's time-of-day greeting. */
export async function getUserProfile(userId: string): Promise<UserProfile> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { name: true, timezone: true },
  });
  return {
    name: user?.name ?? "Trader",
    timezone: user?.timezone ?? "UTC",
  };
}
