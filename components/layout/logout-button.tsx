"use client";

import { LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

export function LogoutButton() {
  return (
    <button
      onClick={() => logoutAction()}
      className="rounded-control p-2 text-text-secondary hover:bg-surface-elevated hover:text-text-primary"
      aria-label="Log out"
      title="Log out"
    >
      <LogOut size={18} />
    </button>
  );
}
