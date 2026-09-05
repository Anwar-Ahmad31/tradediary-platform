import { cookies } from "next/headers";
import { Search, Bell } from "lucide-react";
import { auth } from "@/auth";
import { LogoutButton } from "./logout-button";
import { ThemeToggle } from "./theme-toggle";
import { MobileNavToggle } from "./mobile-nav-toggle";
import { THEME_COOKIE, type Theme } from "@/lib/theme";

// Server component: reads the real session (Module 01 requirement),
// replacing the earlier placeholder "U" avatar.
export async function Topbar() {
  const session = await auth();
  const user = session?.user;
  const initial = user?.name?.[0]?.toUpperCase() ?? "U";
  const theme: Theme = cookies().get(THEME_COOKIE)?.value === "light" ? "light" : "dark";

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-background px-4 sm:px-6">
      <div className="flex items-center gap-2">
        <MobileNavToggle />
        <div className="hidden items-center gap-2 rounded-control border border-border bg-surface px-3 py-1.5 text-sm text-text-secondary sm:flex sm:w-72">
          <Search size={16} />
          <input
            type="text"
            placeholder="Search trades, symbols..."
            className="w-full bg-transparent outline-none placeholder:text-text-secondary"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <ThemeToggle initialTheme={theme} />

        <button
          className="relative rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
          aria-label="Notifications"
        >
          <Bell size={18} />
        </button>

        <div className="flex items-center gap-2">
          <div
            className="h-8 w-8 rounded-full bg-primary/20 flex items-center justify-center text-sm font-medium text-primary"
            title={user?.name ?? ""}
          >
            {initial}
          </div>
          <span className="hidden text-sm text-text-primary sm:inline">
            {user?.name ?? "Trader"}
          </span>
        </div>

        <LogoutButton />
      </div>
    </header>
  );
}
