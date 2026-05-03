"use client";

import { useState } from "react";

import type { RecommendationResponse } from "@/app/types";
import { useFarmContext } from "@/src/components/farm-provider";
import { Badge } from "@/src/components/ui/badge";
import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { api } from "@/src/lib/api";
import { demoScenarios } from "@/src/lib/demo-scenarios";

export default function ScenariosPage() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const [result, setResult] = useState<RecommendationResponse | null>(null);
  const [active, setActive] = useState<string>("");
  const [compareId, setCompareId] = useState<string>("");

  const runScenario = async (id: string) => {
    const scenario = demoScenarios.find((item) => item.id === id);
    if (!scenario) return;
    setActive(id);
    const response = await api.getRecommendation({
      ...scenario.payload,
      farm_id: activeFarmId ?? undefined,
      crop_type: activeFarm?.crop_type ?? scenario.payload.crop_type,
    });
    setResult(response);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-amber-950">Demo Scenarios</h1>
      <p className="text-xs text-amber-900/70">Active farm: {activeFarm ? activeFarm.name : "Not selected"}</p>
      <p className="text-sm text-amber-900/80">
        Explore realistic farm situations with assumptions, expected outcomes, and recommended actions.
      </p>
      <div className="grid gap-3 md:grid-cols-3">
        {demoScenarios.map((scenario) => (
          <Card key={scenario.id}>
            <CardTitle className="text-base">{scenario.title}</CardTitle>
            <CardDescription className="mt-2">{scenario.description}</CardDescription>
            <p className="mt-1 text-xs text-amber-900/80">Objective: {scenario.objective}</p>
            <p className="mt-1 text-xs text-amber-900/70">Expected: {scenario.expected_outcome}</p>
            <Button className="mt-3" variant={active === scenario.id ? "default" : "outline"} onClick={() => runScenario(scenario.id)}>
              Run Scenario
            </Button>
            <Button
              className="mt-2"
              variant={compareId === scenario.id ? "default" : "ghost"}
              onClick={() => setCompareId(scenario.id)}
            >
              Compare
            </Button>
          </Card>
        ))}
      </div>
      {result ? (
        <Card className="space-y-2">
          <CardTitle>Scenario Output</CardTitle>
          <Badge variant={result.pest_risk === "High" ? "danger" : result.pest_risk === "Medium" ? "warning" : "success"}>
            Pest Risk {result.pest_risk}
          </Badge>
          <p className="text-sm text-amber-900">Action: {result.irrigation_action}</p>
          <p className="text-sm text-amber-900/80">{result.explanation}</p>
          {active ? (
            <div className="mt-2 rounded-md border border-amber-200 bg-amber-50 p-2">
              <p className="text-xs font-semibold text-amber-900">Action Checklist</p>
              <ul className="list-disc pl-4 text-xs text-amber-900/80">
                {demoScenarios
                  .find((scenario) => scenario.id === active)
                  ?.recommended_actions.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          ) : null}
        </Card>
      ) : null}
      {compareId && active && compareId !== active ? (
        <Card>
          <CardTitle>Scenario Comparison</CardTitle>
          <p className="text-sm text-amber-900/80">
            Active: {demoScenarios.find((s) => s.id === active)?.title} vs Compare:{" "}
            {demoScenarios.find((s) => s.id === compareId)?.title}
          </p>
        </Card>
      ) : null}
    </div>
  );
}
