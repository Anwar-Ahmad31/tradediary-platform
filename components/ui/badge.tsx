import { cn } from "@/lib/utils";

interface BadgeProps {
  children: React.ReactNode;
  tone?: "neutral" | "profit" | "loss" | "primary";
  /** Optional colored swatch before the label — used for Tag chips
   * (Module 08), where color is per-tag and stored in the DB rather than
   * one of the fixed `tone` values. */
  dotColor?: string;
  className?: string;
}

export function Badge({ children, tone = "neutral", dotColor, className }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium",
        tone === "neutral" && "bg-surface-elevated text-text-secondary",
        tone === "profit" && "bg-profit/10 text-profit",
        tone === "loss" && "bg-loss/10 text-loss",
        tone === "primary" && "bg-primary/10 text-primary",
        className
      )}
    >
      {dotColor && (
        <span
          className="mr-1.5 inline-block h-1.5 w-1.5 shrink-0 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {children}
    </span>
  );
}
