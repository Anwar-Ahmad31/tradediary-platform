import { cn } from "@/lib/utils";

interface StatCardProps {
  label: string;
  value: string;
  /** If provided, colors the value green/red based on sign. Omit for neutral stats. */
  tone?: "profit" | "loss" | "neutral";
}

export function StatCard({ label, value, tone = "neutral" }: StatCardProps) {
  return (
    <div className="rounded-card border border-border bg-surface p-6">
      <p className="text-sm text-text-secondary">{label}</p>
      <p
        className={cn(
          "mt-2 font-numeric text-3xl font-bold",
          tone === "profit" && "text-profit",
          tone === "loss" && "text-loss",
          tone === "neutral" && "text-text-primary"
        )}
      >
        {value}
      </p>
    </div>
  );
}
