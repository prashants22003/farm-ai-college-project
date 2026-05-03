"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";

import { Badge } from "@/src/components/ui/badge";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { ClimateGauge } from "@/src/components/charts/climate-gauge";
import { useFarmContext } from "@/src/components/farm-provider";
import { api } from "@/src/lib/api";

export default function Home() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const [snapshot, setSnapshot] = useState({
    temp: "--",
    humidity: 0,
    condition: "Not loaded",
    recommendation: "Run irrigation analysis",
    pestRisk: "Unknown",
    records: 0,
    gideonSummary: "Gathering daily farm context...",
    moisture: "--",
    rainfall: "--",
    irrigationActive: false,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!activeFarmId) return;
    const load = async () => {
      try {
        setLoading(true);
        const [weather, records, recommendation, telemetry, gideon] = await Promise.all([
          api.getWeather({ farm_id: activeFarmId }),
          api.getCropRecords(activeFarmId),
          api.getRecommendation({
            farm_id: activeFarmId,
            crop_type: activeFarm?.crop_type ?? "Paddy",
          }),
          api.getSensorSnapshot(activeFarmId),
          api.chat({
            session_id: "dashboard-summary",
            page: "/",
            farm_id: activeFarmId,
            page_context: { source: "dashboard_boot", active_farm: activeFarm?.name },
            message: "Give one sentence farm status report for today.",
          }),
        ]);
        setSnapshot({
          temp: `${weather.current.temp_c.toFixed(1)} C`,
          humidity: weather.current.humidity,
          condition: weather.current.condition,
          recommendation: recommendation.irrigation_action,
          pestRisk: recommendation.pest_risk,
          records: records.length,
          gideonSummary: gideon.reply,
          moisture: `${recommendation.score_breakdown.moisture_score ? (recommendation.score_breakdown.moisture_score * 100).toFixed(0) : "0"}%`,
          rainfall: `${weather.current.rainfall_mm.toFixed(1)} mm`,
          irrigationActive: telemetry.irrigation_active ?? false,
        });
      } catch {
        // keep defaults for empty/offline state
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, [activeFarmId, activeFarm?.crop_type, activeFarm?.name]);

  const title = useMemo(() => {
    if (!activeFarm) return "FarmGideon Command Center";
    return `${activeFarm.name} Command Center`;
  }, [activeFarm]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Badge variant="success">Operational Snapshot</Badge>
        <h1 className="text-3xl font-bold tracking-tight text-[#1b4332]">{title}</h1>
        <p className="max-w-3xl text-[#1b4332]/80">
          Use this dashboard to decide what to do next: check weather risk, run irrigation decisions, inspect crop
          history, and take assistant-guided actions.
        </p>
      </div>
      <motion.section
        className="grid gap-4 md:grid-cols-4"
        initial="hidden"
        animate="show"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
      >
        <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
          <Card>
            <CardTitle className="text-4xl">{snapshot.temp}</CardTitle>
            <CardDescription>Current Temperature</CardDescription>
          </Card>
        </motion.div>
        <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
          <Card>
            <CardTitle className="text-4xl">{snapshot.condition}</CardTitle>
            <CardDescription>Weather Condition</CardDescription>
          </Card>
        </motion.div>
        <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
          <Card>
            <CardTitle className="text-4xl">{snapshot.recommendation}</CardTitle>
            <CardDescription>Irrigation Decision</CardDescription>
          </Card>
        </motion.div>
        <motion.div variants={{ hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0 } }}>
          <Card>
            <CardTitle className="text-4xl">{snapshot.records}</CardTitle>
            <CardDescription>Tracked Crop Records</CardDescription>
          </Card>
        </motion.div>
      </motion.section>
      <section className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardTitle>{snapshot.moisture}</CardTitle>
          <CardDescription>Moisture Signal</CardDescription>
        </Card>
        <Card>
          <CardTitle>{snapshot.rainfall}</CardTitle>
          <CardDescription>Current Rainfall</CardDescription>
        </Card>
        <Card>
          <CardTitle>{snapshot.irrigationActive ? "Active" : "Idle"}</CardTitle>
          <CardDescription>Irrigation State</CardDescription>
        </Card>
      </section>
      <section className="grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardTitle>The Gideon Card</CardTitle>
          <CardDescription>{snapshot.gideonSummary}</CardDescription>
        </Card>
        <Card>
          <ClimateGauge label="Humidity %" value={snapshot.humidity} max={100} />
        </Card>
      </section>
      <Card>
        <CardTitle>Recommended Next Actions</CardTitle>
        <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-[#1b4332]/80">
          <li>Open Weather and validate rainfall risk before watering.</li>
          <li>Use Irrigation AI to confirm action and confidence.</li>
          <li>Review Crop Records and update today’s operations.</li>
          <li>Ask the assistant from any page for context-based guidance.</li>
        </ul>
      </Card>
      <Card>
        <CardTitle>Current Risk Signal</CardTitle>
        <CardDescription>
          Pest risk is currently marked as <span className="font-semibold text-[#ff9f1c]">{snapshot.pestRisk}</span>.{" "}
          {loading ? "Refreshing farm telemetry..." : "Combine this with humidity and crop stage before deciding interventions."}
        </CardDescription>
      </Card>
    </div>
  );
}
