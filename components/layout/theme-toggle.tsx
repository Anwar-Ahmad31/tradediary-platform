"use client";

import { useState, useTransition } from "react";
import { Sun, Moon } from "lucide-react";
import { setTheme } from "@/lib/actions/theme";
import type { Theme } from "@/lib/theme";

export function ThemeToggle({ initialTheme }: { initialTheme: Theme }) {
  const [theme, setThemeState] = useState<Theme>(initialTheme);
  const [, startTransition] = useTransition();

  function toggle() {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setThemeState(next);
    // Flip the class immediately — don't wait on the server action, or the
    // toggle would feel laggy. The cookie write below just makes the
    // choice stick on the next page load.
    document.documentElement.classList.remove("dark", "light");
    document.documentElement.classList.add(next);
    startTransition(() => {
      setTheme(next);
    });
  }

  return (
    <button
      onClick={toggle}
      className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
    >
      {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}
