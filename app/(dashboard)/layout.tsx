export const dynamic = "force-dynamic";

import { redirect } from "next/navigation";
import { Sidebar } from "@/components/layout/sidebar";
import { Topbar } from "@/components/layout/topbar";
import { MobileNavProvider } from "@/components/layout/mobile-nav-context";
import { auth } from "@/auth";
import { shouldShowOnboarding } from "@/lib/queries/onboarding";

// This layout wraps every authenticated page (Dashboard, Journal, Analytics, etc.)
// The (dashboard) folder name is a Next.js "route group" - it organizes routes
// and shares this layout WITHOUT adding "/dashboard" to every URL.
export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Route is already protected by middleware.ts, so a session is guaranteed
  // here — see auth.ts / CLAUDE.md "Decisions already made" (JWT sessions).
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }
  const userId = session.user.id;

  // Module 13 onboarding gate — brand-new users (zero trades, haven't been
  // through or explicitly skipped onboarding) get sent to /onboarding
  // before they ever see the dashboard shell. /onboarding lives under a
  // separate (onboarding) route group specifically so it doesn't inherit
  // this same check and loop.
  if (await shouldShowOnboarding(userId)) {
    redirect("/onboarding");
  }

  return (
    <MobileNavProvider>
      <div className="flex h-screen overflow-hidden">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Topbar />
          <main className="flex-1 overflow-y-auto bg-background p-4 sm:p-6">
            {children}
          </main>
        </div>
      </div>
    </MobileNavProvider>
  );
}
