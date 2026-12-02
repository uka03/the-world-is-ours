"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { Map as MLMap, ExpressionSpecification } from "maplibre-gl";
import { Search, Globe2, Map as MapIcon, Loader2 } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { CountryPanel } from "./country-panel";
import { STATUS_META, type VisitStatus } from "./status";
import { loadCountry, type CountryDetail } from "@/app/actions/countries";
import { cn } from "@/lib/utils";

export type MapCountry = { iso3: string; name: string; flag: string; continent: string; continentCode: string; lat: number; lng: number; areaKm2: number; capital: string };
type Statuses = Record<string, VisitStatus>;

const OCEAN = "#E6EBEC";
const NOT_COUNTED = "#E3DFD6";
const CONTINENT_VIEW: Record<string, { center: [number, number]; zoom: number }> = {
  ALL: { center: [12, 22], zoom: 1.25 },
  AS: { center: [92, 28], zoom: 2.1 },
  EU: { center: [16, 52], zoom: 3 },
  AF: { center: [18, 3], zoom: 2.3 },
  NA: { center: [-88, 30], zoom: 2.1 },
  SA: { center: [-60, -20], zoom: 2.4 },
  OC: { center: [160, -15], zoom: 2.3 },
};

export function WorldMap({ countries, initialStatuses, continents, myName }: { countries: MapCountry[]; initialStatuses: Statuses; continents: { code: string; name: string }[]; myName: string }) {
  const router = useRouter();
  const params = useSearchParams();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const [statuses, setStatuses] = useState<Statuses>(initialStatuses);
  const [continent, setContinent] = useState("ALL");
  const [globe, setGlobe] = useState(false);
  const [hover, setHover] = useState<{ x: number; y: number; iso3: string | null; name: string; kind: string } | null>(null);
  const [selected, setSelected] = useState<string | null>(params.get("c")?.toUpperCase() ?? null);
  const [detail, setDetail] = useState<CountryDetail | null>(null);
  const [q, setQ] = useState("");
  const byIso = useMemo(() => Object.fromEntries(countries.map((c) => [c.iso3, c])), [countries]);

  // ---- colour expression from statuses
  const fillExpr = useMemo((): ExpressionSpecification => {
    const groups: (string | string[])[] = [];
    for (const s of ["VISITED", "PLANNED", "DREAM"] as const) {
      const list = Object.entries(statuses).filter(([, v]) => v === s).map(([k]) => k);
      if (list.length) groups.push(list, STATUS_META[s].color);
    }
    const byStatus = groups.length ? (["match", ["get", "iso3"], ...groups, STATUS_META.NONE.color] as unknown as ExpressionSpecification) : STATUS_META.NONE.color;
    return ["case", ["==", ["get", "kind"], "country"], byStatus, ["==", ["get", "kind"], "antarctica"], "#F1F0EC", NOT_COUNTED] as unknown as ExpressionSpecification;
  }, [statuses]);

  const opacityExpr = useMemo((): ExpressionSpecification | number => {
    if (continent === "ALL") return 1;
    const inC = countries.filter((c) => c.continentCode === continent).map((c) => c.iso3);
    return ["case", ["in", ["get", "iso3"], ["literal", inC]], 1, 0.28] as unknown as ExpressionSpecification;
  }, [continent, countries]);

  // ---- init map once
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const maplibregl = (await import("maplibre-gl")).default;
      if (cancelled || !box.current) return;
      const small = countries.filter((c) => c.areaKm2 < 6000 || c.iso3 === "TUV");
      const map = new maplibregl.Map({
        container: box.current,
        style: {
          version: 8,
          sources: {
            countries: { type: "geojson", data: "/geo/countries.geojson" },
            small: {
              type: "geojson",
              data: { type: "FeatureCollection", features: small.map((c) => ({ type: "Feature", properties: { iso3: c.iso3, kind: "country" }, geometry: { type: "Point", coordinates: [c.lng, c.lat] } })) },
            },
          },
          layers: [
            { id: "ocean", type: "background", paint: { "background-color": OCEAN } },
            { id: "fill", type: "fill", source: "countries", paint: { "fill-color": STATUS_META.NONE.color, "fill-opacity": 1 } },
            { id: "borders", type: "line", source: "countries", paint: { "line-color": "#FFFFFF", "line-width": ["interpolate", ["linear"], ["zoom"], 1, 0.4, 5, 1.2] } },
            { id: "disputed", type: "line", source: "countries", filter: ["==", ["get", "kind"], "disputed"], paint: { "line-color": "#8C8A84", "line-width": 0.8, "line-dasharray": [2, 2] } },
            { id: "hover", type: "line", source: "countries", filter: ["==", ["get", "iso3"], ""], paint: { "line-color": "#101C2C", "line-width": 1.6 } },
            { id: "selected", type: "line", source: "countries", filter: ["==", ["get", "iso3"], ""], paint: { "line-color": "#A8874D", "line-width": 2.4 } },
            { id: "small", type: "circle", source: "small", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 1, 3, 5, 7], "circle-color": STATUS_META.NONE.color, "circle-stroke-color": "#FFFFFF", "circle-stroke-width": 1 } },
          ],
        },
        center: CONTINENT_VIEW.ALL.center,
        zoom: CONTINENT_VIEW.ALL.zoom,
        minZoom: 0.8,
        maxZoom: 7,
        renderWorldCopies: false,
        attributionControl: { compact: true, customAttribution: "Natural Earth" },
        dragRotate: false,
      });
      map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      map.touchZoomRotate.disableRotation();

      const onMove = (e: maplibregl.MapLayerMouseEvent) => {
        const f = e.features?.[0];
        if (!f) return;
        const iso3 = (f.properties?.iso3 as string) || null;
        map.getCanvas().style.cursor = iso3 ? "pointer" : "default";
        map.setFilter("hover", ["==", ["get", "iso3"], iso3 ?? "__none"]);
        setHover({ x: e.point.x, y: e.point.y, iso3, name: (f.properties?.name as string) ?? "", kind: (f.properties?.kind as string) ?? "" });
      };
      const onLeave = () => {
        map.getCanvas().style.cursor = "";
        map.setFilter("hover", ["==", ["get", "iso3"], "__none"]);
        setHover(null);
      };
      const onClick = (e: maplibregl.MapLayerMouseEvent) => {
        const iso3 = e.features?.[0]?.properties?.iso3 as string | undefined;
        if (iso3) setSelected(iso3);
      };
      for (const layer of ["fill", "small"]) {
        map.on("mousemove", layer, onMove);
        map.on("mouseleave", layer, onLeave);
        map.on("click", layer, onClick);
      }
      map.on("load", () => {
        if (!cancelled) setReady(true);
      });
      mapRef.current = map;
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
  }, [countries]);

  // ---- paint updates
  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setPaintProperty("fill", "fill-color", fillExpr);
    map.setPaintProperty("small", "circle-color", fillExpr);
    map.setPaintProperty("fill", "fill-opacity", opacityExpr);
    map.setPaintProperty("small", "circle-opacity", opacityExpr);
  }, [ready, fillExpr, opacityExpr]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setFilter("selected", ["==", ["get", "iso3"], selected ?? "__none"]);
  }, [ready, selected]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    map.setProjection({ type: globe ? "globe" : "mercator" });
    if (globe) map.easeTo({ zoom: Math.min(map.getZoom(), 1.6) });
  }, [ready, globe]);

  useEffect(() => {
    const map = mapRef.current;
    if (!ready || !map) return;
    const v = CONTINENT_VIEW[continent];
    map.flyTo({ center: v.center, zoom: v.zoom, duration: 1200, essential: true });
  }, [ready, continent]);

  // ---- detail loading
  const reload = useCallback(async (iso3: string) => {
    const d = await loadCountry(iso3);
    setDetail(d);
    setStatuses((prev) => {
      const next = { ...prev };
      if (d.status) next[iso3] = d.status;
      else delete next[iso3];
      return next;
    });
  }, []);

  useEffect(() => {
    if (!selected) {
      setDetail(null);
      return;
    }
    setDetail(null);
    reload(selected);
    const c = byIso[selected];
    const map = mapRef.current;
    if (c && map && ready) map.easeTo({ center: [c.lng, c.lat], zoom: Math.max(map.getZoom(), c.areaKm2 > 2_000_000 ? 2.2 : 3.4), duration: 900 });
  }, [selected, reload, byIso, ready]);

  // ---- stats
  const scope = continent === "ALL" ? countries : countries.filter((c) => c.continentCode === continent);
  const count = (s: VisitStatus) => scope.filter((c) => statuses[c.iso3] === s).length;
  const visited = count("VISITED");
  const planned = count("PLANNED");
  const dream = count("DREAM");
  const none = scope.length - visited - planned - dream;

  const matches = q.trim() ? countries.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()) || c.capital.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 7) : [];
  const hovered = hover?.iso3 ? byIso[hover.iso3] : null;

  return (
    <div className="flex flex-col lg:h-[calc(100svh)]">
      {/* Toolbar */}
      <div className="z-10 grid gap-4 border-b border-sand bg-ivory px-5 py-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center lg:px-12">
        <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
          <h1 className="text-[40px] leading-none">World Map</h1>
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
            {[
              ["VISITED", visited],
              ["PLANNED", planned],
              ["DREAM", dream],
              ["NONE", none],
            ].map(([k, n]) => (
              <div key={k as string} className="flex items-center gap-2">
                <span className="size-3 rounded-full" style={{ background: STATUS_META[k as keyof typeof STATUS_META].color }} />
                <dt className="text-muted">{k === "DREAM" ? "Dream" : STATUS_META[k as keyof typeof STATUS_META].label}</dt>
                <dd className="num text-[20px] leading-none">{n as number}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <label htmlFor="map-search" className="sr-only">Search countries</label>
          <input id="map-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a country or capital"
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              const t = e.currentTarget.value.trim().toLowerCase();
              const hit = t && (countries.find((c) => c.name.toLowerCase() === t) ?? countries.find((c) => c.name.toLowerCase().includes(t) || c.capital.toLowerCase().includes(t)));
              // Open on the next frame: opening during the keydown lets Radix treat it as an outside interaction and close at once.
              if (hit) { e.currentTarget.blur(); setQ(""); requestAnimationFrame(() => setSelected(hit.iso3)); }
            }}
            className="field pl-9" autoComplete="off" />
          {matches.length ? (
            <ul className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-[4px] border border-sand bg-white shadow-lg" role="listbox">
              {matches.map((m) => (
                <li key={m.iso3}>
                  <button className="flex w-full items-center gap-3 px-3 py-2.5 text-left text-[14px] hover:bg-ivory" onClick={() => { setSelected(m.iso3); setQ(""); }}>
                    <span className="text-xl">{m.flag}</span>
                    <span className="flex-1">{m.name}</span>
                    <span className="text-[13px] text-muted">{m.continent}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2 lg:col-span-2">
          {[{ code: "ALL", name: "All continents" }, ...continents].map((c) => (
            <button key={c.code} onClick={() => setContinent(c.code)} className={cn("chip", continent === c.code && "chip-on")}>{c.name}</button>
          ))}
          <button onClick={() => setGlobe((g) => !g)} className="chip ml-auto" aria-pressed={globe}>
            {globe ? <MapIcon className="size-4" /> : <Globe2 className="size-4" />} {globe ? "Flat map" : "Globe"}
          </button>
        </div>
      </div>

      {/* Map */}
      <div className="relative h-[68svh] min-h-[420px] lg:h-auto lg:min-h-0 lg:flex-1">
        <div ref={box} className="h-full w-full" />
        {!ready ? (
          <div className="absolute inset-0 grid place-items-center bg-[#E6EBEC]">
            <span className="flex items-center gap-2 text-[14px] text-muted"><Loader2 className="size-4 animate-spin" /> Drawing 195 countries…</span>
          </div>
        ) : null}
        {hover ? (
          <div className="pointer-events-none absolute z-10 min-w-48 -translate-x-1/2 -translate-y-[calc(100%+14px)] rounded-[4px] bg-navy px-3.5 py-2.5 text-ivory shadow-xl" style={{ left: hover.x, top: hover.y }}>
            {hovered ? (
              <>
                <div className="flex items-center gap-2"><span className="text-2xl leading-none">{hovered.flag}</span><span className="font-display text-xl leading-none">{hovered.name}</span></div>
                <div className="mt-1 text-[13px] text-ivory/65">{hovered.continent} · {statuses[hovered.iso3] ? STATUS_META[statuses[hovered.iso3]].label : "Not planned"}</div>
              </>
            ) : (
              <>
                <div className="font-display text-xl leading-none">{hover.name}</div>
                <div className="mt-1 max-w-56 text-[13px] text-ivory/65">{hover.kind === "antarctica" ? "Antarctica · Year 10 expedition" : hover.kind === "disputed" ? "Disputed or partially recognised. Not counted among the 195." : "Territory. Not counted among the 195."}</div>
              </>
            )}
          </div>
        ) : null}
        <p className="pointer-events-none absolute bottom-2 left-3 max-w-[60%] text-[11px] text-muted">Borders: Natural Earth 1:50m. Dashed lines mark disputed areas. Showing borders does not imply endorsement.</p>
      </div>

      <Dialog side open={!!selected} onOpenChange={(v) => { if (!v) { setSelected(null); router.replace("/map", { scroll: false }); } }} title={selected ? byIso[selected]?.name ?? "Country" : "Country"} description={selected ? `${byIso[selected]?.continent} · Capital ${byIso[selected]?.capital}` : undefined}>
        {detail && detail.iso3 === selected ? (
          <CountryPanel detail={detail} myName={myName} onChanged={() => { reload(detail.iso3); router.refresh(); }} />
        ) : (
          <div className="flex items-center gap-2 py-10 text-muted"><Loader2 className="size-4 animate-spin" /> Loading…</div>
        )}
      </Dialog>
    </div>
  );
}

