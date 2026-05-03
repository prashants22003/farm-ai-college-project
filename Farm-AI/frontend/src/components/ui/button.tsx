import * as React from "react";

import { cn } from "@/src/lib/utils";

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost";
};

export function Button({ className, variant = "default", ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex items-center justify-center rounded-[24px] px-4 py-2 text-sm font-medium transition",
        "disabled:cursor-not-allowed disabled:opacity-50",
        variant === "default" && "bg-[#1b4332] text-white hover:bg-[#143528]",
        variant === "outline" && "border border-[#1b4332]/20 bg-white text-[#1b4332] hover:bg-[#1b4332]/5",
        variant === "ghost" && "text-[#1b4332] hover:bg-[#1b4332]/10",
        className,
      )}
      {...props}
    />
  );
}
