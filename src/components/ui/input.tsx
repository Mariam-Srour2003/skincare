import * as React from "react";
import { cn } from "@/lib/utils";

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const fieldClass =
  "h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[15px] text-ink outline-none transition-colors placeholder:text-muted/70 hover:border-muted/50 focus-visible:border-sage focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage/25 aria-[invalid=true]:border-danger";

export const Input = React.forwardRef<HTMLInputElement, InputProps>(({ className, ...props }, ref) => (
  <input ref={ref} className={cn(fieldClass, "file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-3 file:py-1 file:text-sm file:font-bold file:text-ink", className)} {...props} />
));

Input.displayName = "Input";
