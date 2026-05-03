"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import type { FarmSummary } from "@/app/types";
import { api } from "@/src/lib/api";

type FarmContextValue = {
  farms: FarmSummary[];
  activeFarmId: string | null;
  activeFarm: FarmSummary | null;
  loading: boolean;
  refreshFarms: () => Promise<void>;
  setActiveFarmId: (farmId: string) => void;
};

const FarmContext = createContext<FarmContextValue | null>(null);

const ACTIVE_FARM_KEY = "farmgideon.activeFarmId";

export function FarmProvider({ children }: { children: React.ReactNode }) {
  const [farms, setFarms] = useState<FarmSummary[]>([]);
  const [activeFarmId, setActiveFarmIdState] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshFarms = useCallback(async () => {
    const list = await api.listFarms();
    setFarms(list);
    setActiveFarmIdState((current) => {
      const stillValid = current && list.some((farm) => farm.farm_id === current);
      if (stillValid) return current;
      const stored = typeof window !== "undefined" ? window.localStorage.getItem(ACTIVE_FARM_KEY) : null;
      if (stored && list.some((farm) => farm.farm_id === stored)) return stored;
      return list[0]?.farm_id ?? null;
    });
  }, []);

  useEffect(() => {
    const load = async () => {
      try {
        await refreshFarms();
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [refreshFarms]);

  const setActiveFarmId = useCallback((farmId: string) => {
    setActiveFarmIdState(farmId);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(ACTIVE_FARM_KEY, farmId);
    }
  }, []);

  const activeFarm = useMemo(
    () => farms.find((farm) => farm.farm_id === activeFarmId) ?? null,
    [activeFarmId, farms],
  );

  const value = useMemo<FarmContextValue>(
    () => ({ farms, activeFarmId, activeFarm, loading, refreshFarms, setActiveFarmId }),
    [farms, activeFarmId, activeFarm, loading, refreshFarms, setActiveFarmId],
  );

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>;
}

export function useFarmContext() {
  const context = useContext(FarmContext);
  if (!context) {
    throw new Error("useFarmContext must be used within FarmProvider");
  }
  return context;
}
