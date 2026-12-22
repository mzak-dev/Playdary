import type { ReactNode } from "react";
import { cn } from "../lib/cn";

export const Tag = ({ children, className }: { children: ReactNode; className?: string }) => (
  <span className={cn("inline-flex items-center rounded-full bg-secondary px-3 py-1 text-xs leading-[18px] font-semibold text-secondary-foreground", className)}>{children}</span>
);
