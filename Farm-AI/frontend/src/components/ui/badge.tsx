import { cn } from "@/src/lib/utils";

export function Badge({
  children,
  variant = "neutral",
}: {
  children: React.ReactNode;
  variant?: "neutral" | "success" | "warning" | "danger";
}) {
  return (
    <span
      className={cn(
        "inline-flex rounded-full px-2.5 py-1 text-xs font-medium",
        variant === "neutral" && "bg-amber-100 text-amber-900",
        variant === "success" && "bg-emerald-100 text-emerald-900",
        variant === "warning" && "bg-yellow-100 text-yellow-900",
        variant === "danger" && "bg-red-100 text-red-900",
      )}
    >
      {children}
    </span>
  );
}
