import { ALL_DIRECTORY_STATIONS, type Station } from "./demo-data";

/** City centres. A station belongs to the nearest one within NEAR_KM. */
const CITIES: [string, number, number][] = [
  ["Chennai", 13.083, 80.27],
  ["Coimbatore", 11.017, 76.956],
  ["Madurai", 9.925, 78.12],
  ["Trichy", 10.79, 78.705],
  ["Salem", 11.664, 78.146],
  ["Tirunelveli", 8.713, 77.757],
  ["Erode", 11.341, 77.717],
  ["Vellore", 12.917, 79.133],
  ["Thoothukudi", 8.764, 78.135],
  ["Thanjavur", 10.787, 79.138],
  ["Dindigul", 10.367, 77.98],
  ["Nagercoil", 8.183, 77.412],
];
export const NEAR_KM = 30;
export const ELSEWHERE = "Elsewhere";
export const CITY_NAMES = [...CITIES.map(([name]) => name), ELSEWHERE];

export function cityOf(s: Pick<Station, "lat" | "lng">): string {
  let best = ELSEWHERE;
  let bestKm = NEAR_KM;
  for (const [name, lat, lng] of CITIES) {
    // Flat-earth distance is good to well under a kilometre at this size
    const km = Math.hypot((s.lat! - lat) * 111.2, (s.lng! - lng) * 111.2 * Math.cos(lat * 0.01745));
    if (km <= bestKm) [best, bestKm] = [name, km];
  }
  return best;
}

export const STATIONS_BY_CITY = new Map(
  CITY_NAMES.map((name) => [name, ALL_DIRECTORY_STATIONS.filter((s) => cityOf(s) === name)]),
);
