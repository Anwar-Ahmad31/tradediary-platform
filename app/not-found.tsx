import Link from "next/link";
import { FileQuestion, LayoutDashboard } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-6 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 text-primary">
        <FileQuestion size={32} />
      </div>

      <h2 className="mt-4 text-2xl font-bold text-text-primary">
        Page Not Found
      </h2>
      <p className="mt-2 max-w-md text-sm text-text-secondary">
        The page you are looking for does not exist or has been moved.
      </p>

      <div className="mt-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-control bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <LayoutDashboard size={16} />
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
