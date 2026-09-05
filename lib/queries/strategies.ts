import { prisma } from "@/lib/prisma";

export interface UserStrategy {
  id: string;
  name: string;
  description: string | null;
  rules: string | null;
  tradeCount: number;
}

export type StrategyDetail = Pick<UserStrategy, "id" | "name" | "description" | "rules">;

/**
 * All strategies for the logged-in user, with a trade count for the list
 * page — used by /strategies (Module 09). Strategy CRUD lives in
 * app/(dashboard)/strategies/actions.ts, per the same "reads in
 * lib/queries/, writes colocated with the route" convention Module 07/08
 * follow.
 */
export async function getUserStrategies(userId: string): Promise<UserStrategy[]> {
  const strategies = await prisma.strategy.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      description: true,
      rules: true,
      _count: { select: { trades: true } },
    },
  });

  return strategies.map((s) => ({
    id: s.id,
    name: s.name,
    description: s.description,
    rules: s.rules,
    tradeCount: s._count.trades,
  }));
}

/**
 * Single strategy, ownership-checked the same way getTradeById() is —
 * never trust a client-supplied id blindly. Used by the strategy
 * detail/edit page.
 */
export async function getStrategyById(
  userId: string,
  id: string
): Promise<StrategyDetail | null> {
  const strategy = await prisma.strategy.findUnique({ where: { id } });
  if (!strategy || strategy.userId !== userId) return null;
  return {
    id: strategy.id,
    name: strategy.name,
    description: strategy.description,
    rules: strategy.rules,
  };
}
