"use client";
import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

type P = { id: string; title: string; lat: number; lng: number; fav: boolean; date: string };

/** Small MapLibre map of journal entries; click a pin to open the entry. */
export function MemoryMap({ points }: { points: P[] }) {
  const box = useRef<HTMLDivElement>(null);
  const router = useRouter();
  useEffect(() => {
    let map: import("maplibre-gl").Map | null = null;
    let cancelled = false;
    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !box.current) return;
      map = new maplibregl.Map({
        container: box.current,
        style: {
          version: 8,
          sources: {
            countries: { type: "geojson", data: "/geo/countries.geojson" },
            pts: { type: "geojson", data: { type: "FeatureCollection", features: points.map((p) => ({ type: "Feature", properties: { id: p.id, title: p.title, fav: p.fav, date: p.date }, geometry: { type: "Point", coordinates: [p.lng, p.lat] } })) } },
          },
          layers: [
            { id: "bg", type: "background", paint: { "background-color": "#19344A" } },
            { id: "land", type: "fill", source: "countries", paint: { "fill-color": "#2A4A5E" } },
            { id: "pins", type: "circle", source: "pts", paint: { "circle-radius": 6, "circle-color": ["case", ["get", "fav"], "#C7A66A", "#F7F5EF"], "circle-stroke-color": "#101C2C", "circle-stroke-width": 1.5 } },
          ],
        },
        center: [20, 30],
        zoom: 0.6,
        attributionControl: false,
        renderWorldCopies: false,
        dragRotate: false,
      });
      const popup = new maplibregl.Popup({ closeButton: false, offset: 10 });
      map.on("mouseenter", "pins", (e) => {
        map!.getCanvas().style.cursor = "pointer";
        const f = e.features?.[0];
        if (!f) return;
        const el = document.createElement("div");
        el.style.cssText = "font:13px Manrope Variable, sans-serif;color:#101C2C";
        const t = document.createElement("strong");
        t.textContent = String(f.properties?.title ?? "");
        const d = document.createElement("div");
        d.textContent = String(f.properties?.date ?? "");
        el.append(t, d);
        popup.setLngLat((f.geometry as GeoJSON.Point).coordinates as [number, number]).setDOMContent(el).addTo(map!);
      });
      map.on("mouseleave", "pins", () => { map!.getCanvas().style.cursor = ""; popup.remove(); });
      map.on("click", "pins", (e) => { const id = e.features?.[0]?.properties?.id; if (id) router.push(`/journal/${id}`); });
      if (points.length > 1) {
        const lngs = points.map((p) => p.lng);
        const lats = points.map((p) => p.lat);
        map.fitBounds([[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]], { padding: 30, maxZoom: 4, duration: 0 });
      }
    })();
    return () => { cancelled = true; map?.remove(); };
  }, [points, router]);
  return <div ref={box} className="h-full w-full" aria-label="Map of journal entries" role="img" />;
}
