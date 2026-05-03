"use client";

import { useState } from "react";

import type { RecommendationInput, RecommendationResponse } from "@/app/types";
import { useFarmContext } from "@/src/components/farm-provider";
import { ScoreChart } from "@/src/components/charts/score-chart";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { api } from "@/src/lib/api";
import { demoScenarios } from "@/src/lib/demo-scenarios";

const initialState: RecommendationInput = {
  soil_moisture: 45,
  humidity: 50,
  temperature_c: 28,
  rainfall_mm: 0,
  crop_type: "Paddy",
};

export default function IrrigationPage() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const [form, setForm] = useState<RecommendationInput>(initialState);
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>("");

  const hydrateFromSensors = async () => {
    if (!activeFarmId) return;
    const snapshot = await api.getSensorSnapshot(activeFarmId);
    setForm((prev) => ({
      ...prev,
      farm_id: activeFarmId,
      soil_moisture: snapshot.soil_moisture,
      humidity: snapshot.humidity,
      temperature_c: snapshot.temperature_c,
      rainfall_mm: snapshot.rainfall_mm,
      crop_type: activeFarm?.crop_type ?? prev.crop_type,
    }));
  };

  const calculate = async () => {
    setLoading(true);
    const response = await api.getRecommendation({
      ...form,
      farm_id: activeFarmId ?? form.farm_id,
      crop_type: form.crop_type || activeFarm?.crop_type || "Paddy",
    });
    setResult(response);
    setLoading(false);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#1b4332]">Irrigation AI</h1>
      <p className="text-sm text-[#1b4332]/80">
        Enter field conditions to get an explainable irrigation decision and pest risk signal.
      </p>
      <Card className="grid gap-3 md:grid-cols-2">
        <div className="space-y-2">
          <CardTitle>Input Conditions</CardTitle>
          <p className="text-xs text-[#1b4332]/70">Active farm: {activeFarm ? activeFarm.name : "Not selected"}</p>
          <Input
            type="number"
            value={form.soil_moisture ?? ""}
            onChange={(e) => setForm({ ...form, soil_moisture: Number(e.target.value) })}
            placeholder="Soil moisture %"
          />
          <Input
            type="number"
            value={form.humidity ?? ""}
            onChange={(e) => setForm({ ...form, humidity: Number(e.target.value) })}
            placeholder="Humidity %"
          />
          <Input
            type="number"
            value={form.temperature_c ?? ""}
            onChange={(e) => setForm({ ...form, temperature_c: Number(e.target.value) })}
            placeholder="Temperature C"
          />
          <Input
            type="number"
            value={form.rainfall_mm ?? ""}
            onChange={(e) => setForm({ ...form, rainfall_mm: Number(e.target.value) })}
            placeholder="Rainfall mm"
          />
          <Input value={form.crop_type} onChange={(e) => setForm({ ...form, crop_type: e.target.value })} placeholder="Crop type" />
          <Button variant="outline" onClick={hydrateFromSensors} disabled={!activeFarmId}>
            Use Live Sensor Defaults
          </Button>
          <Button onClick={calculate} disabled={loading}>
            {loading ? "Calculating..." : "Get Recommendation"}
          </Button>
        </div>
        <div className="space-y-2">
          <CardTitle>One-click Demo Scenarios</CardTitle>
          <CardDescription>Use presentation presets and run scoring instantly.</CardDescription>
          {demoScenarios.map((scenario) => (
            <Button
              key={scenario.id}
              variant="outline"
              className="w-full justify-start"
              onClick={() => {
                setForm({ ...scenario.payload, farm_id: activeFarmId ?? undefined });
                setSelectedScenarioId(scenario.id);
              }}
            >
              {scenario.title}
            </Button>
          ))}
          {selectedScenarioId ? (
            <div className="rounded-[16px] border border-[#1b4332]/20 bg-white p-2 text-xs text-[#1b4332]">
              {demoScenarios.find((item) => item.id === selectedScenarioId)?.description}
            </div>
          ) : null}
        </div>
      </Card>

      {result ? (
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <CardTitle>{result.irrigation_action}</CardTitle>
            <Badge variant={result.pest_risk === "High" ? "danger" : result.pest_risk === "Medium" ? "warning" : "success"}>
              Pest Risk: {result.pest_risk}
            </Badge>
          </div>
          <p className="text-sm text-[#1b4332]/80">{result.explanation}</p>
          {result.ai_rationale ? (
            <p className="rounded-[16px] border border-[#ff9f1c]/30 bg-[#ff9f1c]/10 p-2 text-sm text-[#1b4332]">
              Gideon insight: {result.ai_rationale}
            </p>
          ) : null}
          <p className="text-sm text-[#1b4332]">Confidence: {(result.confidence * 100).toFixed(0)}%</p>
          <div className="max-w-sm">
            <ScoreChart
              irrigationScore={result.score_breakdown.irrigation_score ?? 0}
              pestScore={result.score_breakdown.pest_score ?? 0}
            />
          </div>
        </Card>
      ) : null}
    </div>
  );
}
