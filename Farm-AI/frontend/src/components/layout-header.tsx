"use client";

import { useFarmContext } from "@/src/components/farm-provider";

export function LayoutHeader() {
  const { activeFarm, loading } = useFarmContext();
  return (
    <header className="mb-4 rounded-[24px] border border-white/40 bg-white/60 px-4 py-3 backdrop-blur-sm">
      <p className="text-xs uppercase tracking-wide text-[#1b4332]/70">FarmGideon AI</p>
      <p className="text-sm text-[#1b4332]">Modern command center for weather, irrigation, crop operations, and AI guidance.</p>
      <p className="mt-1 text-xs text-[#1b4332]/70">
        Active farm: {loading ? "Loading..." : activeFarm ? `${activeFarm.name} (${activeFarm.crop_type})` : "Not selected"}
      </p>
    </header>
  );
}
