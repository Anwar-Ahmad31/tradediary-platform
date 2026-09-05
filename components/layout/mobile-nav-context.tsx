"use client";

import { createContext, useContext, useState } from "react";

interface MobileNavState {
  open: boolean;
  setOpen: (open: boolean) => void;
}

const MobileNavContext = createContext<MobileNavState | null>(null);

/**
 * Wraps the whole dashboard shell (Sidebar + Topbar + page content) so the
 * Topbar's hamburger button and the Sidebar's mobile drawer — two separate
 * components — can share one open/closed state without prop-drilling
 * through the Server Component layout between them.
 */
export function MobileNavProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <MobileNavContext.Provider value={{ open, setOpen }}>
      {children}
    </MobileNavContext.Provider>
  );
}

export function useMobileNav(): MobileNavState {
  const ctx = useContext(MobileNavContext);
  if (!ctx) {
    throw new Error("useMobileNav must be used within a MobileNavProvider");
  }
  return ctx;
}
