import * as React from "react";

import { cn } from "@/src/lib/utils";

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-md border border-amber-200 bg-white px-3 py-2 text-sm text-amber-900",
        "placeholder:text-amber-700/50 focus:border-emerald-700 focus:outline-none",
        props.className,
      )}
    />
  );
}
