"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  LayoutDashboard,
  BookOpen,
  ListChecks,
  Brain,
  BarChart3,
  Calendar,
  FileText,
  Settings,
  ChevronsLeft,
  ChevronsRight,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useMobileNav } from "./mobile-nav-context";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Journal", href: "/trades", icon: BookOpen },
  { label: "Strategies", href: "/strategies", icon: ListChecks },
  { label: "Psychology", href: "/psychology", icon: Brain },
  { label: "Analytics", href: "/analytics", icon: BarChart3 },
  { label: "Calendar", href: "/calendar", icon: Calendar },
  { label: "Reports", href: "/reports", icon: FileText },
  { label: "Settings", href: "/settings", icon: Settings },
];

function NavLinks({
  collapsed,
  onNavigate,
}: {
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  return (
    <nav className="flex-1 space-y-1 px-3 py-2">
      {NAV_ITEMS.map((item) => {
        const isActive = pathname?.startsWith(item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            )}
          >
            <Icon size={18} className="shrink-0" />
            {!collapsed && <span>{item.label}</span>}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const { open, setOpen } = useMobileNav();

  return (
    <>
      {/* Desktop sidebar — always part of the flex layout from md: up.
          Unchanged from before Module 13 except being hidden below md:. */}
      <aside
        className={cn(
          "hidden h-screen flex-col border-r border-border bg-surface transition-all duration-200 md:flex",
          collapsed ? "w-[72px]" : "w-[240px]"
        )}
      >
        <div className="flex h-16 items-center px-4">
          {!collapsed && (
            <span className="text-lg font-semibold text-text-primary">
              TradeDiary
            </span>
          )}
        </div>

        <NavLinks collapsed={collapsed} />

        <div className="border-t border-border p-3">
          <button
            onClick={() => setCollapsed((c) => !c)}
            className="flex w-full items-center justify-center rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}
          </button>
        </div>
      </aside>

      {/* Mobile drawer — overlay + backdrop, only exists below md:. Opened
          via the Topbar's hamburger (MobileNavToggle), both sharing state
          through MobileNavContext since they're separate components. */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="fixed inset-0 z-40 bg-black/60 md:hidden"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              key="drawer"
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ type: "tween", duration: 0.2 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[260px] flex-col border-r border-border bg-surface md:hidden"
            >
              <div className="flex h-16 items-center justify-between px-4">
                <span className="text-lg font-semibold text-text-primary">
                  TradeDiary
                </span>
                <button
                  onClick={() => setOpen(false)}
                  className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
                  aria-label="Close navigation menu"
                >
                  <X size={18} />
                </button>
              </div>
              <NavLinks collapsed={false} onNavigate={() => setOpen(false)} />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
