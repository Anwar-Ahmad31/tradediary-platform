export const dynamic = "force-dynamic";

import { auth } from "@/auth";
import { getUserTags } from "@/lib/queries/tags";
import { TagsManager } from "@/components/settings/tags-manager";

export const metadata = {
  title: "Tags — Settings — TradeDiary",
};

export default async function TagsSettingsPage() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const tags = await getUserTags(session.user.id);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Tags</h1>
        <p className="text-sm text-text-secondary">
          Mistakes, lessons, emotions, and custom labels you can attach to
          trades from the trade form or a trade&apos;s detail page.
        </p>
      </div>

      <TagsManager initialTags={tags} />
    </div>
  );
}
