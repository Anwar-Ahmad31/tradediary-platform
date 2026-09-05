import { prisma } from "@/lib/prisma";

export interface UserTag {
  id: string;
  name: string;
  type: string;
  color: string;
}

/**
 * All tags for the logged-in user, sorted by type then name — used by the
 * Settings > Tags management page and the trade form's tag picker
 * (Module 08). Tag CRUD itself lives in
 * app/(dashboard)/settings/tags/actions.ts, per the "reads go in
 * lib/queries/, writes stay colocated with their route" convention.
 */
export async function getUserTags(userId: string): Promise<UserTag[]> {
  return prisma.tag.findMany({
    where: { userId },
    orderBy: [{ type: "asc" }, { name: "asc" }],
    select: { id: true, name: true, type: true, color: true },
  });
}
