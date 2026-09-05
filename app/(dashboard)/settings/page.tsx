import Link from "next/link";
import { User, Tag, CreditCard } from "lucide-react";

export const metadata = {
  title: "Settings — TradeDiary",
};

export default function SettingsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-text-primary">Settings</h1>
        <p className="text-sm text-text-secondary">
          Manage your TradeDiary preferences.
        </p>
      </div>

      <Link
        href="/settings/profile"
        className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 transition-colors hover:bg-surface-elevated"
      >
        <User size={18} className="text-text-secondary" />
        <div>
          <p className="text-sm font-medium text-text-primary">Profile</p>
          <p className="text-xs text-text-secondary">
            Currency, starting balance, and timezone.
          </p>
        </div>
      </Link>

      <Link
        href="/settings/tags"
        className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 transition-colors hover:bg-surface-elevated"
      >
        <Tag size={18} className="text-text-secondary" />
        <div>
          <p className="text-sm font-medium text-text-primary">Tags</p>
          <p className="text-xs text-text-secondary">
            Create and manage mistake, lesson, and emotion tags for trades.
          </p>
        </div>
      </Link>

      <Link
        href="/settings/billing"
        className="flex items-center gap-3 rounded-card border border-border bg-surface p-4 transition-colors hover:bg-surface-elevated"
      >
        <CreditCard size={18} className="text-text-secondary" />
        <div>
          <p className="text-sm font-medium text-text-primary">Billing</p>
          <p className="text-xs text-text-secondary">
            View your plan, upgrade to Pro, or manage your subscription.
          </p>
        </div>
      </Link>
    </div>
  );
}
