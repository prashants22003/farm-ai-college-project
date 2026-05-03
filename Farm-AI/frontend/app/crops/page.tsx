"use client";

import { FormEvent, useEffect, useState } from "react";

import type { CropRecord } from "@/app/types";
import { useFarmContext } from "@/src/components/farm-provider";
import { CropTrendChart } from "@/src/components/charts/crop-trend-chart";
import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { api } from "@/src/lib/api";

export default function CropsPage() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const [records, setRecords] = useState<CropRecord[]>([]);
  const [saved, setSaved] = useState(false);
  const [cropFilter, setCropFilter] = useState("");
  const [stageFilter, setStageFilter] = useState("");
  const [form, setForm] = useState({
    crop_name: "Paddy",
    stage: "Vegetative",
    water_used_liters: 120,
    fertilizer_kg: 10,
    note: "",
  });

  useEffect(() => {
    if (!activeFarmId) return;
    const timer = setTimeout(() => {
      void api.getCropRecords(activeFarmId).then(setRecords);
    }, 0);
    return () => clearTimeout(timer);
  }, [activeFarmId]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!activeFarmId) return;
    await api.createCropRecord({ ...form, farm_id: activeFarmId });
    const list = await api.getCropRecords(activeFarmId);
    setRecords(list);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const filtered = records
    .slice()
    .reverse()
    .filter(
      (record) =>
        record.crop_name.toLowerCase().includes(cropFilter.toLowerCase()) &&
        record.stage.toLowerCase().includes(stageFilter.toLowerCase()),
    );

  const totals = filtered.reduce(
    (acc, record) => {
      acc.water += record.water_used_liters;
      acc.fertilizer += record.fertilizer_kg;
      return acc;
    },
    { water: 0, fertilizer: 0 },
  );

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#1b4332]">Crop Records</h1>
      <p className="text-xs text-[#1b4332]/70">Active farm: {activeFarm ? activeFarm.name : "Not selected"}</p>
      <Card>
        <CardTitle>Log Activity</CardTitle>
        <CardDescription>Track operations history so irrigation and input decisions are evidence-based.</CardDescription>
        <form className="mt-3 grid gap-2 md:grid-cols-2" onSubmit={submit}>
          <Input value={form.crop_name} onChange={(e) => setForm({ ...form, crop_name: e.target.value })} />
          <Input value={form.stage} onChange={(e) => setForm({ ...form, stage: e.target.value })} />
          <Input
            type="number"
            value={form.water_used_liters}
            onChange={(e) => setForm({ ...form, water_used_liters: Number(e.target.value) })}
          />
          <Input
            type="number"
            value={form.fertilizer_kg}
            onChange={(e) => setForm({ ...form, fertilizer_kg: Number(e.target.value) })}
          />
          <Input
            className="md:col-span-2"
            value={form.note}
            onChange={(e) => setForm({ ...form, note: e.target.value })}
            placeholder="Notes"
          />
          <Button type="submit" className="md:col-span-2">
            Save Record
          </Button>
          {saved ? <p className="md:col-span-2 text-sm text-[#1b4332]">Saved. Record persisted to storage.</p> : null}
        </form>
      </Card>
      <Card>
        <CardTitle>Input Trends</CardTitle>
        <CardDescription>Visualize water and fertilizer history to guide next cycle decisions.</CardDescription>
        <div className="mt-3">
          <CropTrendChart
            labels={filtered
              .slice()
              .reverse()
              .map((record) => new Date(record.timestamp).toLocaleDateString())}
            waterSeries={filtered.slice().reverse().map((record) => record.water_used_liters)}
            fertilizerSeries={filtered.slice().reverse().map((record) => record.fertilizer_kg)}
          />
        </div>
      </Card>

      <Card>
        <CardTitle>Records Explorer</CardTitle>
        <div className="mt-3 grid gap-2 md:grid-cols-2">
          <Input placeholder="Filter by crop name" value={cropFilter} onChange={(e) => setCropFilter(e.target.value)} />
          <Input placeholder="Filter by stage" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)} />
        </div>
        <p className="mt-2 text-xs text-[#1b4332]/80">
          Entries: {filtered.length} | Water total: {totals.water.toFixed(1)}L | Fertilizer total:{" "}
          {totals.fertilizer.toFixed(1)}kg
        </p>
        <div className="mt-3 space-y-2">
          {filtered.length === 0 ? (
            <p className="text-sm text-[#1b4332]/70">No records yet.</p>
          ) : (
            filtered.map((record) => (
                <div key={record.id} className="rounded-md border border-amber-200 p-3 text-sm">
                  <p className="font-medium">
                    {record.crop_name} - {record.stage}
                  </p>
                  <p className="text-xs text-[#1b4332]/70">{new Date(record.timestamp).toLocaleString()}</p>
                  <p>
                    Water: {record.water_used_liters}L | Fertilizer: {record.fertilizer_kg}kg
                  </p>
                  {record.note ? <p>Note: {record.note}</p> : null}
                </div>
              ))
          )}
        </div>
      </Card>
    </div>
  );
}
