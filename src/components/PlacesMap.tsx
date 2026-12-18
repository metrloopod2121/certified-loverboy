"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, ChevronDown } from "lucide-react";
import maplibregl from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import "./map-theme.css";
import { MAP_STYLE_URL, MOSCOW_CENTER, FOCUS_ZOOM, createPlaceMarkerElement } from "./mapInternals";
import { useT } from "@/hooks/useLang";
import { normalizeMetroValue } from "@/lib/metro";

export type MapMarker = {
  id: string;
  lat: number;
  lng: number;
  title: string;
  address: string | null;
  metro: string | null;
  url: string | null;
  priceNote: string | null;
  tags: string[];
};

export default function PlacesMap({
  markers,
  focusMarkerId = null,
}: {
  markers: MapMarker[];
  /** Location id to fly to and pop open once it shows up in `markers` -- set when arriving from
   *  Storage's "show on map" button. */
  focusMarkerId?: string | null;
}) {
  const t = useT();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const selected = markers.find((marker) => marker.id === selectedId);
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerInstancesRef = useRef<Record<string, maplibregl.Marker>>({});
  const focusedIdRef = useRef<string | null>(null);

  // Created once and lives for the component's lifetime -- markers and the focus target are
  // synced via separate effects below instead of recreating the map itself.
  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE_URL,
      center: MOSCOW_CENTER,
      zoom: 11,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: { compact: true },
    });
    map.touchZoomRotate.disableRotation();
    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Rebuilds all markers whenever the list changes (filters, initial load) -- infrequent enough
  // that a full remove+recreate is simpler than diffing, and markers are positioned independently
  // of the map's own gesture handling so this has no bearing on pan/zoom smoothness. Markers can
  // be added as soon as the map exists -- unlike map data layers, they don't need the style to
  // have finished loading.
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markerInstancesRef.current).forEach((marker) => marker.remove());
    markerInstancesRef.current = {};

    for (const marker of markers) {
      const element = createPlaceMarkerElement(marker.tags.includes("date"));
      element.setAttribute("role", "button");
      element.setAttribute("aria-label", marker.title);
      element.tabIndex = 0;
      function selectMarker() { setSelectedId(marker.id); setExpanded(false); }
      element.addEventListener("click", selectMarker);
      element.addEventListener("keydown", (event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectMarker(); } });
      const instance = new maplibregl.Marker({ element })
        .setLngLat([marker.lng, marker.lat])
        .addTo(map);
      markerInstancesRef.current[marker.id] = instance;
    }
  }, [markers]);

  // Flies to and pops open a specific marker once it shows up -- used when arriving from
  // Storage's "show on map" button, where the marker list loads asynchronously (own /api/date-ideas
  // fetch) after this component has already mounted. Fires once per focusMarkerId; further manual
  // panning/zooming isn't overridden.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focusMarkerId || focusedIdRef.current === focusMarkerId) return;
    const marker = markers.find((m) => m.id === focusMarkerId);
    if (!marker) return;

    focusedIdRef.current = focusMarkerId;
    map.flyTo({ center: [marker.lng, marker.lat], zoom: FOCUS_ZOOM });
    queueMicrotask(() => { setSelectedId(focusMarkerId); setExpanded(false); });
  }, [markers, focusMarkerId]);

  return <>
    <div ref={containerRef} className="h-full w-full" />
    {selected && <section className="map-place-sheet" aria-label={selected.title}>
      <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded} aria-label={selected.title}>{expanded ? <ChevronDown size={20}/> : <ChevronUp size={20}/>}</button>
      <h2>{selected.title}</h2>
      <p>{[normalizeMetroValue(selected.metro), selected.priceNote].filter(Boolean).join(" · ")}</p>
      {expanded && <div className="map-sheet-details"><p>{selected.address}</p><p>{selected.tags.join(" · ")}</p>{selected.url && <a href={selected.url} target="_blank" rel="noreferrer">{t("linkWord")}</a>}</div>}
    </section>}
  </>;
}
