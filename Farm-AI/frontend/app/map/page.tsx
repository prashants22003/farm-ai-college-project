"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import * as turf from "@turf/turf";

import { Button } from "@/src/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/src/components/ui/card";
import { useFarmContext } from "@/src/components/farm-provider";
import { Input } from "@/src/components/ui/input";
import { api } from "@/src/lib/api";

type LatLngPoint = [number, number];

const MapCanvas = dynamic(
  () => import("@/src/components/map-canvas").then((mod) => mod.MapCanvas),
  { ssr: false },
);

export default function MapPage() {
  const { activeFarm, activeFarmId, refreshFarms, setActiveFarmId } = useFarmContext();
  const [marker, setMarker] = useState<LatLngPoint | null>(null);
  const [polygonPoints, setPolygonPoints] = useState<LatLngPoint[]>([]);
  const [boundaryMode, setBoundaryMode] = useState(false);
  const [fieldName, setFieldName] = useState("Primary Field");
  const [cropType, setCropType] = useState("Paddy");
  const [areaHectares, setAreaHectares] = useState(1);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<Array<{ place_name: string; lat: string; lon: string }>>([]);
  const [mapCenter, setMapCenter] = useState<LatLngPoint>([17.385, 78.4867]);
  const [status, setStatus] = useState("Click map once to smart-select field location.");
  const [newFarmName, setNewFarmName] = useState("");
  const [newFarmCrop, setNewFarmCrop] = useState("Paddy");

  useEffect(() => {
    if (!activeFarmId) return;
    const loadProfile = async () => {
      try {
        const profile = await api.getFieldProfile(activeFarmId);
        setMarker([profile.lat, profile.lon]);
        setMapCenter([profile.lat, profile.lon]);
        setFieldName(profile.field_name);
        setCropType(profile.crop_type);
        setAreaHectares(profile.area_hectares);
      } catch {
        // keep defaults
      }
    };
    void loadProfile();
  }, [activeFarmId]);

  const vertexCount = useMemo(() => polygonPoints.length, [polygonPoints.length]);
  const polygonAreaHectares = useMemo(() => {
    if (polygonPoints.length < 3) return 0;
    const coordinates = polygonPoints.map(([lat, lon]) => [lon, lat]);
    const polygon = turf.polygon([[...coordinates, coordinates[0]]]);
    return turf.area(polygon) / 10000;
  }, [polygonPoints]);

  const selectLocation = (location: { place_name: string; lat: string; lon: string }) => {
    const nextPoint: LatLngPoint = [Number(location.lat), Number(location.lon)];
    setMarker(nextPoint);
    setMapCenter(nextPoint);
    setStatus(`Selected ${location.place_name}`);
    setSearchResults([]);
  };

  const searchLocation = useCallback(async (query?: string) => {
    const q = (query ?? searchQuery).trim();
    if (q.length < 2) {
      setSearchResults([]);
      return [];
    }
    const data = await api.searchLocations(q);
    setSearchResults(data);
    return data;
  }, [searchQuery]);

  const onSearchSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const data = await searchLocation();
    if (data.length > 0) {
      selectLocation(data[0]);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      void searchLocation(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery, searchLocation]);

  const saveFieldProfile = async () => {
    if (!marker) {
      setStatus("Set location first using smart-select or search.");
      return;
    }
    if (!activeFarmId) {
      setStatus("Create or select a farm first.");
      return;
    }
    await api.updateFieldProfile({
      field_name: fieldName,
      crop_type: cropType,
      lat: marker[0],
      lon: marker[1],
      area_hectares: areaHectares,
    }, activeFarmId);
    if (polygonPoints.length >= 3) {
      await api.updateFarmBoundaries(
        activeFarmId,
        polygonPoints.map(([lat, lon]) => ({ lat, lon })),
      );
    }
    await refreshFarms();
    setStatus("Field profile saved. Weather and yield features now use this location.");
  };

  const registerFarm = async () => {
    if (!newFarmName.trim() || !marker) {
      setStatus("Provide farm name and location before registration.");
      return;
    }
    const created = await api.createFarm({
      name: newFarmName.trim(),
      crop_type: newFarmCrop.trim() || "Paddy",
      lat: marker[0],
      lon: marker[1],
      area_hectares: areaHectares,
      boundaries: polygonPoints.map(([lat, lon]) => ({ lat, lon })),
    });
    await refreshFarms();
    setActiveFarmId(created.farm_id);
    setNewFarmName("");
    setStatus(`Registered ${created.name}. Switched active context.`);
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-[#1b4332]">Map & Planning</h1>
      <p className="text-sm text-[#1b4332]/80">
        Smart-select your field location, optionally draw boundary points for geometry, and save area for weather and
        yield estimation.
      </p>
      <Card className="space-y-3">
        <CardTitle>Map Controls</CardTitle>
        <CardDescription>
          Search locations, then click the map to set field center. Active farm: {activeFarm ? activeFarm.name : "Not selected"}.
        </CardDescription>
        <div className="grid gap-2 md:grid-cols-3">
          <Input value={fieldName} onChange={(e) => setFieldName(e.target.value)} placeholder="Field name" />
          <Input value={cropType} onChange={(e) => setCropType(e.target.value)} placeholder="Crop type" />
          <Input
            type="number"
            value={areaHectares}
            onChange={(e) => setAreaHectares(Number(e.target.value))}
            placeholder="Area (ha)"
          />
        </div>
        <form className="flex gap-2" onSubmit={onSearchSubmit}>
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search location"
          />
          <Button type="submit">Search</Button>
        </form>
        {searchResults.length > 0 ? (
          <div className="space-y-1">
            {searchResults.map((result) => (
              <button
                key={result.place_name}
                type="button"
                className="w-full rounded-[16px] border border-[#1b4332]/20 px-3 py-2 text-left text-sm text-[#1b4332] hover:bg-[#1b4332]/5"
                onClick={() => selectLocation(result)}
              >
                {result.place_name}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button variant={boundaryMode ? "default" : "outline"} onClick={() => setBoundaryMode((prev) => !prev)}>
            Boundary Mode
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              setPolygonPoints([]);
              setMarker(null);
              setStatus("Cleared map selection.");
            }}
          >
            Clear
          </Button>
          <Button onClick={saveFieldProfile}>Save Field Profile</Button>
          <Button variant="outline" onClick={registerFarm}>
            Register as New Farm
          </Button>
          {polygonAreaHectares > 0 ? (
            <Button variant="ghost" onClick={() => setAreaHectares(Number(polygonAreaHectares.toFixed(2)))}>
              Use Computed Area ({polygonAreaHectares.toFixed(2)} ha)
            </Button>
          ) : null}
        </div>
        <p className="text-sm text-[#1b4332]/80">{status}</p>
        <p className="text-xs text-[#1b4332]/70">Vertices: {vertexCount}</p>
        <div className="grid gap-2 rounded-[16px] border border-[#1b4332]/20 p-3 md:grid-cols-2">
          <Input placeholder="New farm name" value={newFarmName} onChange={(e) => setNewFarmName(e.target.value)} />
          <Input placeholder="New farm crop type" value={newFarmCrop} onChange={(e) => setNewFarmCrop(e.target.value)} />
        </div>
      </Card>

      <MapCanvas
        marker={marker}
        center={mapCenter}
        polygonPoints={polygonPoints}
        onMapClick={(point) => {
          if (boundaryMode) {
            setPolygonPoints((prev) => [...prev, point]);
            return;
          }
          setMarker(point);
          setMapCenter(point);
          setStatus(`Location selected at lat ${point[0].toFixed(4)}, lon ${point[1].toFixed(4)}.`);
        }}
      />
    </div>
  );
}
