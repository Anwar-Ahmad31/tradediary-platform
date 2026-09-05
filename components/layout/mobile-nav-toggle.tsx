"use client";

import { Menu } from "lucide-react";
import { useMobileNav } from "./mobile-nav-context";

export function MobileNavToggle() {
  const { setOpen } = useMobileNav();

  return (
    <button
      onClick={() => setOpen(true)}
      className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary md:hidden"
      aria-label="Open navigation menu"
    >
      <Menu size={20} />
    </button>
  );
}
