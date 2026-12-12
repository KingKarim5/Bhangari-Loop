"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MlMap, Marker } from "maplibre-gl";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Btn, MaterialDot, SampleBadge } from "@/components/kit";
import { AREAS, type AreaId } from "@/lib/areas";
import { useT } from "@/lib/i18n";
import { MATERIALS, type MaterialId } from "@/lib/materials";
import type { ScoredPickup } from "@/lib/matching";
import { estimateValue, formatNum, formatTaka, totalKg } from "@/lib/pricing";
import { householdById } from "@/lib/seed";
import { approxSpot, areaCentre, buildSkyline, type Skyline } from "@/lib/skyline";
import { useTheme } from "@/lib/theme";
import type { PickupRequest } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Free OpenStreetMap vector styles from OpenFreeMap: no API key or sign-up needed. */
const STYLES = {
  light: "https://tiles.openfreemap.org/styles/liberty",
  dark: "https://tiles.openfreemap.org/styles/dark",
} as const;

const ORANGE = "#e8561c";
const GREEN = "#1d7a4c";
const PITCH = 58;
const BEARING = -24;

type Status = "loading" | "ready" | "nogl";

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

interface MapProps {
  open: ScoredPickup[];
  route: PickupRequest[];
  base: AreaId;
  onAccept: (r: PickupRequest) => void;
}

/** Each theme has its own base map style, so the map is rebuilt when the theme changes. */
export default function ScrapMap(props: MapProps) {
  const theme = useTheme();
  return <ScrapMapView key={theme} theme={theme} {...props} />;
}

function ScrapMapView({ open, route, base, onAccept, theme }: MapProps & { theme: "light" | "dark" }) {
  const { t, lang } = useT();
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MlMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const flying = useRef(false);
  const [status, setStatus] = useState<Status>("loading");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [is3d, setIs3d] = useState(true);
  const [isFlying, setIsFlying] = useState(false);

  const skyline = useMemo(() => buildSkyline(open.map((s) => s.request), route, base), [open, route, base]);
  const skyRef = useRef<Skyline>(skyline);
  useEffect(() => {
    skyRef.current = skyline;
  }, [skyline]);

  // Create the map (again when the theme changes, since each theme has its own base style).
  useEffect(() => {
    let cancelled = false;
    let map: MlMap | undefined;

    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled || !box.current) return;
      // The worker is served from our own site (copied there by scripts/copy-maplibre-worker.mjs).
      ml.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs");
      try {
        map = new ml.Map({
          container: box.current,
          style: STYLES[theme],
          center: skyRef.current.centre,
          zoom: 12.6,
          pitch: 0,
          bearing: 0,
          maxPitch: 70,
          cooperativeGestures: true,
          attributionControl: { compact: true },
        });
      } catch {
        setStatus("nogl");
        return;
      }
      mapRef.current = map;
      map.addControl(new ml.NavigationControl({ visualizePitch: true }), "top-right");

      map.on("load", () => {
        if (!map || cancelled) return;
        const m = map;
        const sky = skyRef.current;

        // 3D buildings: the light style has them; the dark style needs its own layer.
        if (m.getLayer("building-3d")) {
          m.setPaintProperty("building-3d", "fill-extrusion-opacity", 0.55);
        } else if (m.getSource("openmaptiles")) {
          m.addLayer({
            id: "building-3d",
            type: "fill-extrusion",
            source: "openmaptiles",
            "source-layer": "building",
            minzoom: 14,
            filter: ["!", ["has", "hide_3d"]],
            paint: {
              "fill-extrusion-base": ["get", "render_min_height"],
              "fill-extrusion-height": ["get", "render_height"],
              "fill-extrusion-color": "#2a2620",
              "fill-extrusion-opacity": 0.8,
            },
          });
        }

        m.addSource("route", { type: "geojson", data: sky.route ?? { type: "FeatureCollection", features: [] } });
        m.addLayer({
          id: "route-glow",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": GREEN, "line-width": 12, "line-opacity": 0.25, "line-blur": 4 },
        });
        m.addLayer({
          id: "route-line",
          type: "line",
          source: "route",
          layout: { "line-cap": "round", "line-join": "round" },
          paint: { "line-color": GREEN, "line-width": 4, "line-dasharray": [1.5, 1.2] },
        });

        m.addSource("spots", { type: "geojson", data: sky.spots });
        m.addLayer({
          id: "spot-halo",
          type: "circle",
          source: "spots",
          paint: {
            "circle-color": ["match", ["get", "status"], "accepted", GREEN, ORANGE],
            "circle-opacity": 0.22,
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 12, 16, 90],
            "circle-stroke-color": ["match", ["get", "status"], "accepted", GREEN, ORANGE],
            "circle-stroke-width": 1.5,
            "circle-stroke-opacity": 0.7,
            "circle-pitch-alignment": "map",
          },
        });
        m.addLayer({
          id: "spot-selected",
          type: "circle",
          source: "spots",
          filter: ["==", ["get", "requestId"], ""],
          paint: {
            "circle-color": "rgba(0,0,0,0)",
            "circle-radius": ["interpolate", ["linear"], ["zoom"], 12, 16, 16, 120],
            "circle-stroke-color": "#ffffff",
            "circle-stroke-width": 3,
            "circle-pitch-alignment": "map",
          },
        });

        m.addSource("towers", { type: "geojson", data: sky.towers });
        m.addLayer({
          id: "tower-blocks",
          type: "fill-extrusion",
          source: "towers",
          paint: {
            "fill-extrusion-color": ["get", "color"],
            "fill-extrusion-base": ["get", "base"],
            "fill-extrusion-height": ["get", "height"],
            "fill-extrusion-opacity": 0.96,
            "fill-extrusion-vertical-gradient": true,
          },
        });

        m.on("click", (e) => {
          if (flying.current) return;
          const hit = m.queryRenderedFeatures(e.point, { layers: ["tower-blocks", "spot-halo"] })[0];
          setSelectedId(hit ? String(hit.properties?.requestId) : null);
        });
        for (const layer of ["tower-blocks", "spot-halo"]) {
          m.on("mouseenter", layer, () => (m.getCanvas().style.cursor = "pointer"));
          m.on("mouseleave", layer, () => (m.getCanvas().style.cursor = ""));
        }

        // Towers grow out of the ground, then the camera tilts into 3D.
        const reduce = prefersReducedMotion();
        if (!reduce) {
          const start = performance.now();
          const grow = (now: number) => {
            if (cancelled || !m.getLayer("tower-blocks")) return;
            const p = Math.min(1, (now - start) / 1400);
            const k = 1 - Math.pow(1 - p, 3);
            m.setPaintProperty("tower-blocks", "fill-extrusion-height", ["*", ["get", "height"], k]);
            m.setPaintProperty("tower-blocks", "fill-extrusion-base", ["*", ["get", "base"], k]);
            if (p < 1) requestAnimationFrame(grow);
          };
          requestAnimationFrame(grow);
        }
        const coords = [areaCentre(base), ...sky.spots.features.map((f) => f.geometry.coordinates)];
        const bounds = coords.reduce(
          (b, c) => b.extend(c),
          new ml.LngLatBounds(coords[0], coords[0]),
        );
        const cam = m.cameraForBounds(bounds, { padding: { top: 90, bottom: 40, left: 50, right: 50 } });
        m.easeTo({
          center: cam?.center ?? sky.centre,
          zoom: Math.min(15, (cam?.zoom ?? 13.6) - 0.15),
          pitch: PITCH,
          bearing: BEARING,
          duration: reduce ? 0 : 2600,
        });
        setStatus("ready");
      });
    })();

    return () => {
      cancelled = true;
      flying.current = false;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      map?.remove();
      mapRef.current = null;
    };
    // The map is rebuilt only for a theme change; data updates go through setData below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme]);

  // Keep the map's data in step with the app.
  useEffect(() => {
    const m = mapRef.current;
    if (status !== "ready" || !m) return;
    (m.getSource("towers") as GeoJSONSource | undefined)?.setData(skyline.towers);
    (m.getSource("spots") as GeoJSONSource | undefined)?.setData(skyline.spots);
    (m.getSource("route") as GeoJSONSource | undefined)?.setData(skyline.route ?? { type: "FeatureCollection", features: [] });
  }, [skyline, status]);

  // Markers for the collector's base and each stop on the route. Built with textContent only.
  useEffect(() => {
    const m = mapRef.current;
    if (status !== "ready" || !m) return;
    let alive = true;
    (async () => {
      const ml = await import("maplibre-gl");
      if (!alive) return;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      const you = document.createElement("div");
      you.className = "scrap-map-you";
      const youLabel = document.createElement("span");
      youLabel.textContent = t("mapYou");
      you.appendChild(youLabel);
      markers.current.push(new ml.Marker({ element: you, anchor: "bottom" }).setLngLat(areaCentre(base)).addTo(m));
      route.forEach((r, i) => {
        const el = document.createElement("div");
        el.className = "scrap-map-stop";
        el.textContent = String(i + 1);
        el.setAttribute("aria-label", t("mapStop", { n: i + 1 }));
        markers.current.push(new ml.Marker({ element: el, anchor: "top", offset: [0, 18] }).setLngLat(approxSpot(r)).addTo(m));
      });
    })();
    return () => {
      alive = false;
    };
  }, [route, base, status, t]);

  // Highlight the chosen pile and bring it into view.
  useEffect(() => {
    const m = mapRef.current;
    if (status !== "ready" || !m) return;
    m.setFilter("spot-selected", ["==", ["get", "requestId"], selectedId ?? ""]);
    if (selectedId && !flying.current) {
      const r = [...open.map((s) => s.request), ...route].find((x) => x.id === selectedId);
      if (r) {
        // Keep the chosen tower clear of the details card (bottom-left, or full width on phones).
        const wide = m.getContainer().clientWidth >= 640;
        m.easeTo({ center: approxSpot(r), offset: [wide ? 140 : 0, -100], duration: 700 });
      }
    }
  }, [selectedId, status, open, route]);

  function toggle3d() {
    const m = mapRef.current;
    if (!m) return;
    const next = !is3d;
    setIs3d(next);
    m.easeTo({ pitch: next ? PITCH : 0, bearing: next ? BEARING : 0, duration: 900 });
  }

  async function flyRoute() {
    const m = mapRef.current;
    if (!m || route.length === 0 || flying.current) return;
    flying.current = true;
    setIsFlying(true);
    setIs3d(true);
    const reduce = prefersReducedMotion();
    let bearing = m.getBearing();
    m.flyTo({ center: areaCentre(base), zoom: 14.8, pitch: 62, bearing, duration: reduce ? 0 : 1800 });
    await m.once("moveend");
    for (const r of route) {
      if (!flying.current) break;
      bearing += 50;
      setSelectedId(r.id);
      m.flyTo({ center: approxSpot(r), zoom: 15.1, pitch: 62, bearing, offset: [0, -60], duration: reduce ? 0 : 2400, essential: false });
      await m.once("moveend");
      await wait(reduce ? 400 : 1100);
    }
    if (flying.current) m.easeTo({ zoom: 14.2, pitch: PITCH, duration: reduce ? 0 : 1400 });
    flying.current = false;
    setIsFlying(false);
  }

  const selected = useMemo(() => {
    if (!selectedId) return null;
    const s = open.find((x) => x.request.id === selectedId);
    if (s) return { request: s.request, score: s.score as number | undefined, stop: undefined as number | undefined };
    const i = route.findIndex((x) => x.id === selectedId);
    return i >= 0 ? { request: route[i], score: undefined, stop: i + 1 } : null;
  }, [selectedId, open, route]);

  const present = useMemo(() => {
    const ids = new Set<MaterialId>();
    for (const r of [...open.map((s) => s.request), ...route]) for (const i of r.items) ids.add(i.material);
    return [...ids];
  }, [open, route]);

  return (
    <div>
      <div className="relative h-[380px] overflow-hidden rounded-2xl bg-paper-2 ring-1 ring-line sm:h-[460px]">
        <div ref={box} className="!absolute inset-0 h-full w-full" />

        {status === "loading" && (
          <div className="absolute inset-0 grid place-items-center text-sm font-semibold text-ink-soft">
            <div className="flex items-center gap-3">
              <span className="h-5 w-5 animate-spin rounded-full border-2 border-scrap/30 border-t-scrap" />
              {t("mapLoading")}
            </div>
          </div>
        )}
        {status === "nogl" && <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-ink-soft">{t("mapNoGl")}</div>}

        {status === "ready" && (
          <>
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 shadow backdrop-blur">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: ORANGE }} /> {t("mapOpen")} ({open.length})
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-card/90 px-2.5 py-1 shadow backdrop-blur">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: GREEN }} /> {t("mapOnRoute")} ({route.length})
              </span>
            </div>

            <div className="absolute left-3 top-12 flex gap-2">
              <button
                type="button"
                onClick={toggle3d}
                className="rounded-full bg-card/95 px-3.5 py-2 text-xs font-bold shadow-lg ring-1 ring-line backdrop-blur transition hover:bg-card"
                aria-pressed={is3d}
              >
                {is3d ? t("map2d") : t("map3d")}
              </button>
              {route.length > 0 && (
                <button
                  type="button"
                  onClick={flyRoute}
                  disabled={isFlying}
                  className="rounded-full bg-gradient-to-r from-[#1d7a4c] to-[#3dba7d] px-3.5 py-2 text-xs font-bold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
                >
                  ✈ {t("mapFly")}
                </button>
              )}
            </div>
          </>
        )}

        <AnimatePresence>
          {selected && (
            <motion.div
              key={selected.request.id}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 16 }}
              transition={{ duration: 0.25 }}
              className="absolute bottom-3 left-3 right-3 max-w-sm rounded-2xl bg-card/95 p-4 shadow-xl ring-1 ring-line backdrop-blur sm:right-auto sm:w-80"
            >
              <PileCard
                request={selected.request}
                score={selected.score}
                stop={selected.stop}
                onClose={() => setSelectedId(null)}
                onAccept={() => onAccept(selected.request)}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-soft">
        {present.map((id) => (
          <span key={id} className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 rounded-[3px]" style={{ background: MATERIALS[id].color }} />
            {MATERIALS[id][lang]}
          </span>
        ))}
      </div>
      <p className="mt-1.5 text-xs text-ink-soft">🔒 {t("mapApprox")}</p>
    </div>
  );

}

function PileCard({
  request: r,
  score,
  stop,
  onClose,
  onAccept: accept,
}: {
  request: PickupRequest;
  score?: number;
  stop?: number;
  onClose: () => void;
  onAccept: () => void;
}) {
  const { t, lang } = useT();
  const hh = householdById(r.householdId);
  const kg = totalKg(r.items);
  const value = estimateValue(r.items);
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-display text-lg font-bold">{hh.name}</span>
            <SampleBadge sample={r.sample} />
          </div>
          <div className="text-xs text-ink-soft">
            {AREAS[r.area][lang]}
            {score !== undefined && ` · ${t("mapScore", { n: formatNum(score, lang, 0) })}`}
            {stop !== undefined && ` · ${t("mapStop", { n: formatNum(stop, lang, 0) })}`}
          </div>
        </div>
        <button type="button" onClick={onClose} aria-label={t("close")} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-paper-2 text-ink-soft hover:text-ink">
          ✕
        </button>
      </div>
      <ul className="mt-3 space-y-1.5">
        {r.items.map((i) => (
          <li key={i.id} className="flex items-center gap-2 text-sm">
            <MaterialDot id={i.material} className="h-6 w-6 rounded-md text-sm" />
            <span className="flex-1 truncate">{MATERIALS[i.material][lang]}</span>
            <span className="font-semibold tabular-nums">
              {formatNum(i.kgMin, lang)}–{formatNum(i.kgMax, lang)} kg
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
        <span className="text-ink-soft">≈{formatNum(kg.mid, lang)} kg</span>
        <span className="font-display text-lg font-bold">
          {formatTaka(value.min, lang)}–{formatTaka(value.max, lang)}
        </span>
      </div>
      {r.status === "open" ? (
        <Btn variant="accent" className="mt-3 w-full" onClick={accept}>
          ✓ {t("accept")}
        </Btn>
      ) : (
        <div className={cn("mt-3 rounded-xl bg-leaf-soft px-3 py-2 text-center text-sm font-semibold text-leaf")}>✓ {t("mapAccepted")}</div>
      )}
    </div>
  );
}
