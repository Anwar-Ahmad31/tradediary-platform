import { cn } from "@/lib/utils";
import { ButtonHTMLAttributes, forwardRef } from "react";

export type ButtonVariant = "primary" | "outline" | "ghost" | "destructive";
export type ButtonSize = "sm" | "md" | "lg";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

/**
 * Returns the same classes <Button> uses, so a <Link> (renders <a>) can be
 * styled identically without nesting a <button> inside an <a> — nesting
 * interactive elements like that is invalid HTML and best avoided.
 */
export function buttonVariants(
  variant: ButtonVariant = "primary",
  size: ButtonSize = "md",
  className?: string
) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-control font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
    variant === "primary" &&
      "bg-primary text-primary-foreground hover:opacity-90",
    variant === "outline" &&
      "border border-border bg-transparent text-text-primary hover:bg-surface-elevated",
    variant === "ghost" &&
      "bg-transparent text-text-secondary hover:bg-surface-elevated hover:text-text-primary",
    variant === "destructive" && "bg-loss text-white hover:opacity-90",
    size === "sm" && "px-3 py-1.5 text-sm",
    size === "md" && "px-4 py-2 text-sm",
    size === "lg" && "px-6 py-3 text-base",
    className
  );
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", ...props }, ref) => {
    return (
      <button
        ref={ref}
        className={buttonVariants(variant, size, className)}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";
