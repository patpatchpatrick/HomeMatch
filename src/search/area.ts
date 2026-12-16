import type { Destination } from "./fields.js";
import type { Candidate } from "./contracts.js";

const noun: Record<Destination, string> = {
  park: "a park",
  cafe: "a café",
  restaurant: "a restaurant",
  trailhead: "a trailhead",
  grocery: "a supermarket",
};
const list = new Intl.ListFormat("en-US", { style: "long", type: "conjunction" });

// EPA's published class breaks apply to block groups. None estimates a route.
export function walkabilityBand(score: number) {
  if (score <= 5.75) return "Least walkable";
  if (score <= 10.5) return "Below average";
  if (score <= 15.25) return "Above average";
  return "Most walkable";
}

export function areaContext(home: Pick<Candidate, "walkability" | "nearby">) {
  const places = Object.entries(home.nearby).sort((a, b) => a[1].miles - b[1].miles);
  const close = places.filter(([, p]) => p.miles <= 0.5).map(([kind]) => noun[kind as Destination]);
  const first = places[0];
  let summary: string | null = null;
  if (close.length) {
    summary = `The map shows ${list.format(close)} within half a mile in a straight line.`;
  } else if (first) {
    summary = `The closest place in this sample is ${noun[first[0] as Destination]}, ${first[1].miles.toFixed(2)} mi away in a straight line.`;
  }
  return {
    band: home.walkability ? walkabilityBand(home.walkability.score) : null,
    summary,
    limitations:
      "EPA rates the Census block group. OpenStreetMap coverage is partial. Walking routes, travel times and access are unverified.",
  };
}
