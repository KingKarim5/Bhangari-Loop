/** Neighbourhoods around Badda, Dhaka, with approximate centre coordinates. */
export const AREA_IDS = [
  "merul_badda",
  "uttar_badda",
  "madhya_badda",
  "rampura",
  "banasree",
  "aftabnagar",
  "gulshan1",
  "niketan",
] as const;

export type AreaId = (typeof AREA_IDS)[number];

export interface Area {
  id: AreaId;
  en: string;
  bn: string;
  lat: number;
  lng: number;
}

export const AREAS: Record<AreaId, Area> = {
  merul_badda: { id: "merul_badda", en: "Merul Badda", bn: "মেরুল বাড্ডা", lat: 23.7718, lng: 90.4262 },
  uttar_badda: { id: "uttar_badda", en: "Uttar Badda", bn: "উত্তর বাড্ডা", lat: 23.7856, lng: 90.4264 },
  madhya_badda: { id: "madhya_badda", en: "Madhya Badda", bn: "মধ্য বাড্ডা", lat: 23.7798, lng: 90.4254 },
  rampura: { id: "rampura", en: "Rampura", bn: "রামপুরা", lat: 23.7612, lng: 90.4209 },
  banasree: { id: "banasree", en: "Banasree", bn: "বনশ্রী", lat: 23.7629, lng: 90.4352 },
  aftabnagar: { id: "aftabnagar", en: "Aftabnagar", bn: "আফতাবনগর", lat: 23.7678, lng: 90.4458 },
  gulshan1: { id: "gulshan1", en: "Gulshan 1", bn: "গুলশান ১", lat: 23.7806, lng: 90.4162 },
  niketan: { id: "niketan", en: "Niketan", bn: "নিকেতন", lat: 23.7731, lng: 90.4114 },
};

/** Great-circle distance in km between two areas. */
export function distanceKm(a: AreaId, b: AreaId): number {
  const p = AREAS[a];
  const q = AREAS[b];
  const R = 6371;
  const dLat = ((q.lat - p.lat) * Math.PI) / 180;
  const dLng = ((q.lng - p.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((p.lat * Math.PI) / 180) * Math.cos((q.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  // Road distance in Dhaka is longer than straight-line: apply a 1.3 detour factor,
  // and treat the same area as ~0.5 km (lanes within the neighbourhood).
  const straight = 2 * R * Math.asin(Math.sqrt(s));
  return a === b ? 0.5 : Math.round(straight * 1.3 * 10) / 10;
}

export function mapsLink(area: AreaId, note: string): string {
  const q = encodeURIComponent(`${note ? note + ", " : ""}${AREAS[area].en}, Dhaka`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}
