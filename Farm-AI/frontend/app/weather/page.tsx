"use client";

import { useState } from "react";

import { WeatherChart } from "@/src/components/charts/weather-chart";
import { useFarmContext } from "@/src/components/farm-provider";
import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { Input } from "@/src/components/ui/input";
import { api } from "@/src/lib/api";
import type { WeatherResponse } from "@/app/types";

export default function WeatherPage() {
  const { activeFarm, activeFarmId } = useFarmContext();
  const [city, setCity] = useState("Hyderabad");
  const [weather, setWeather] = useState<WeatherResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchWeather = async (mode: "farm" | "city" = "farm") => {
    try {
      setLoading(true);
      setError("");
      const data =
        mode === "city"
          ? await api.getWeather({ city })
          : await api.getWeather({ farm_id: activeFarmId ?? undefined });
      setWeather(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch weather");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-amber-950">Weather Insights</h1>
      <p className="text-sm text-amber-900/80">
        Check current conditions and near-term forecast to decide whether to irrigate now or delay.
      </p>
      <Card className="space-y-3">
        <CardTitle>Live Weather Search</CardTitle>
        <CardDescription>
          Fetch weather by active farm location ({activeFarm ? activeFarm.name : "not selected"}) or by city override.
        </CardDescription>
        <div className="flex gap-2">
          <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Enter city" />
          <Button onClick={() => fetchWeather("city")} disabled={loading}>
            {loading ? "Loading..." : "City"}
          </Button>
          <Button onClick={() => fetchWeather("farm")} disabled={loading || !activeFarmId} variant="outline">
            Active Farm
          </Button>
        </div>
        {error ? <p className="text-sm text-red-700">{error}</p> : null}
      </Card>

      {weather ? (
        <>
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardTitle>{weather.current.temp_c.toFixed(1)} C</CardTitle>
              <CardDescription>Temperature</CardDescription>
            </Card>
            <Card>
              <CardTitle>{weather.current.humidity}%</CardTitle>
              <CardDescription>Humidity</CardDescription>
            </Card>
            <Card>
              <CardTitle>{weather.current.rainfall_mm.toFixed(1)} mm</CardTitle>
              <CardDescription>Rainfall (1h)</CardDescription>
            </Card>
            <Card>
              <CardTitle>{weather.current.condition}</CardTitle>
              <CardDescription>Condition at {weather.current.location}</CardDescription>
            </Card>
          </div>
          <Card>
            <CardTitle>Forecast Trends</CardTitle>
            <WeatherChart
              labels={weather.forecast.map((item) => new Date(item.timestamp).toLocaleString())}
              temperatureData={weather.forecast.map((item) => item.temp_c)}
              rainfallData={weather.forecast.map((item) => item.rainfall_mm)}
            />
          </Card>
        </>
      ) : null}
    </div>
  );
}
