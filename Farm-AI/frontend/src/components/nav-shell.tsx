"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CloudSun, Leaf, Map, MessageCircle, Sprout, Waves, Workflow } from "lucide-react";

import { useFarmContext } from "@/src/components/farm-provider";
import { cn } from "@/src/lib/utils";

const links = [
  { href: "/", label: "Dashboard", icon: Workflow },
  { href: "/weather", label: "Weather", icon: CloudSun },
  { href: "/map", label: "Field Map", icon: Map },
  { href: "/irrigation", label: "Irrigation AI", icon: Waves },
  { href: "/crops", label: "Crop Records", icon: Sprout },
  { href: "/chat", label: "Assistant", icon: MessageCircle },
  { href: "/scenarios", label: "Demo Scenarios", icon: Leaf },
];

export function NavShell() {
  const pathname = usePathname();
  const { farms, activeFarmId, setActiveFarmId } = useFarmContext();

  return (
    <aside className="w-full rounded-[24px] border border-white/40 bg-[rgba(255,255,255,0.72)] p-3 backdrop-blur-md lg:w-60">
      <h2 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-[#1b4332]/70">Navigate</h2>
      <nav className="space-y-1">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-2 rounded-[16px] px-3 py-2 text-sm text-[#1b4332] transition",
                active ? "bg-[#1b4332] text-white" : "hover:bg-[#1b4332]/10",
              )}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="mt-4 border-t border-[#1b4332]/10 pt-3">
        <h3 className="mb-2 px-2 text-xs font-semibold uppercase tracking-wide text-[#1b4332]/60">My Farms</h3>
        <div className="space-y-1">
          {farms.map((farm) => (
            <button
              key={farm.farm_id}
              type="button"
              onClick={() => setActiveFarmId(farm.farm_id)}
              className={cn(
                "w-full rounded-[14px] px-2 py-2 text-left text-xs transition",
                activeFarmId === farm.farm_id ? "bg-emerald-700 text-white" : "bg-white/60 text-[#1b4332] hover:bg-[#1b4332]/10",
              )}
            >
              <p className="font-semibold">{farm.name}</p>
              <p className="opacity-80">{farm.crop_type}</p>
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
