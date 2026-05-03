"use client";

import "leaflet/dist/leaflet.css";

import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Polygon, TileLayer, useMap, useMapEvents } from "react-leaflet";
import * as turf from "@turf/turf";

type LatLngPoint = [number, number];

export function MapCanvas({
  marker,
  center,
  polygonPoints,
  onMapClick,
}: {
  marker: LatLngPoint | null;
  center: LatLngPoint;
  polygonPoints: LatLngPoint[];
  onMapClick: (point: LatLngPoint) => void;
}) {
  const metrics = useMemo(() => {
    if (polygonPoints.length < 3) {
      return { areaHectares: 0, perimeterKm: 0 };
    }
    const coordinates = polygonPoints.map(([lat, lng]) => [lng, lat]);
    const closedRing = [...coordinates, coordinates[0]];
    const polygon = turf.polygon([closedRing]);
    const areaSqM = turf.area(polygon);
    const perimeterKm = turf.length(turf.lineString(closedRing), { units: "kilometers" });
    return {
      areaHectares: areaSqM / 10000,
      perimeterKm,
    };
  }, [polygonPoints]);

  return (
    <div className="space-y-3">
      <MapContainer
        center={center}
        zoom={11}
        className="h-[420px] w-full rounded-[24px]"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapClickCapture onMapClick={onMapClick} />
        <RecenterMap center={center} />
        {marker ? <Marker position={marker} /> : null}
        {polygonPoints.length >= 3 ? <Polygon positions={polygonPoints} pathOptions={{ color: "#FF9F1C" }} /> : null}
      </MapContainer>
      <div className="grid gap-2 md:grid-cols-2">
        <div className="rounded-[16px] border border-[#1b4332]/20 bg-white p-3 text-sm text-[#1b4332]">
          Area: <span className="font-semibold">{metrics.areaHectares.toFixed(2)} ha</span>
        </div>
        <div className="rounded-[16px] border border-[#1b4332]/20 bg-white p-3 text-sm text-[#1b4332]">
          Perimeter: <span className="font-semibold">{metrics.perimeterKm.toFixed(2)} km</span>
        </div>
      </div>
    </div>
  );
}

function RecenterMap({ center }: { center: LatLngPoint }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, map.getZoom(), { animate: true });
  }, [center, map]);
  return null;
}

function MapClickCapture({
  onMapClick,
}: {
  onMapClick: (point: LatLngPoint) => void;
}) {
  useMapEvents({
    click(event) {
      onMapClick([event.latlng.lat, event.latlng.lng]);
    },
  });
  return null;
}
