import { cn } from "@/lib/utils";
import { InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, error, ...props }, ref) => {
    return (
      <div className="w-full">
        <input
          ref={ref}
          className={cn(
            "w-full rounded-control border bg-surface px-3 py-2 text-sm text-text-primary outline-none placeholder:text-text-secondary",
            "focus:ring-2 focus:ring-primary/50",
            error ? "border-loss" : "border-border",
            className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-loss">{error}</p>}
      </div>
    );
  }
);
Input.displayName = "Input";
