import { marketKey } from "../domain/property.js";
import { criteria, type Criteria, type Candidate, type PropertySearchBackend } from "./contracts.js";
import { weights } from "./contracts.js";
import { areaContext } from "./area.js";

const label = {
  bedrooms: "bedrooms",
  bathrooms: "bathrooms",
  yearBuilt: "year built",
  lotSize: "lot sq ft",
  squareFootage: "living sq ft",
};
function explain(home: Candidate, input: Criteria) {
  let known = 0,
    total = 0;
  const evidence = input.preferences.map((pref) => {
    const actual = home[pref.field];
    const weight = weights[pref.importance];
    total += weight;
    if (actual !== null) known += weight;
    const state = actual === null ? "unknown" : actual >= pref.target ? "met" : "unmet";
    const proxy = pref.proxyFor ? ` (proxy for ${pref.proxyFor}, unverified)` : "";
    return {
      state,
      weight,
      explanation: `${label[pref.field]}: ${actual ?? "unknown"}, preferred ≥ ${pref.target}${proxy}`,
    };
  });
  for (const pref of input.nearby) {
    const place = home.nearby[pref.category];
    if (pref.importance !== "required") {
      total += weights[pref.importance];
      if (place) known += weights[pref.importance];
    }
    evidence.push({
      weight: pref.importance === "required" ? 0 : weights[pref.importance],
      state: !place ? "unknown" : place.miles <= pref.maxMiles ? "met" : "unmet",
      explanation: place
        ? `${pref.category} · ${place.name} · ${place.miles.toFixed(2)} mi straight-line (target ≤ ${pref.maxMiles} mi)`
        : `No verified ${pref.category} distance in this partial map sample.`,
    });
  }
  if (input.preferWalkability) {
    const weight = weights[input.preferWalkability];
    total += weight;
    if (home.walkability) known += weight;
    evidence.push({
      weight,
      state: home.walkability ? "graded" : "unknown",
      explanation: home.walkability
        ? `EPA area index · ${home.walkability.score.toFixed(2)}/20 · higher preferred`
        : "EPA area index unavailable.",
    });
  }
  return { ...home, area: areaContext(home), evidence, evidenceCoverage: total ? known / total : null };
}
export class SearchService {
  constructor(private readonly backend: PropertySearchBackend) {}
  async coverage() {
    const markets = await this.backend.coverage();
    return {
      markets,
      listingTypes: ["sale"],
      partial: true,
      imagery: markets.some((m) => m.streetPreviews > 0),
      amenities: markets.some((m) => m.homesWithNearbyPlaces > 0),
      walkability: markets.some((m) => m.homesWithWalkability > 0),
      limitations:
        "Property records and nearby places have partial coverage. Street panoramas show nearby roads. Distances are straight-line from mapped OpenStreetMap features, with no access or route verification.",
    };
  }
  async details(propertyId: string, listingId?: string) {
    const home = await this.backend.details(propertyId, listingId);
    return home ? { ...home, area: areaContext(home) } : null;
  }
  async search(raw: unknown) {
    const input = criteria.parse(raw);
    const markets = await this.backend.coverage();
    const keys = new Set(input.cities.map(marketKey));
    const covered = markets.filter((m) => keys.has(marketKey(m)));
    const uncovered = input.cities.filter((m) => !covered.some((c) => marketKey(m) === marketKey(c)));
    const common = {
      criteria: input,
      covered,
      uncovered,
      partial: true,
      homes: [] as ReturnType<typeof explain>[],
    };
    if (input.unsupportedRequirements.length || input.listingType !== "sale") {
      return {
        ...common,
        status: "unverifiable",
        total: null,
        message:
          "Cannot verify these requirements: " +
          [
            ...input.unsupportedRequirements,
            ...(input.listingType === "rental" ? ["rental listings"] : []),
          ].join(", "),
      };
    }
    if (!covered.length)
      return {
        ...common,
        status: "uncovered",
        total: null,
        message: "No indexed sales coverage for the requested cities.",
      };
    if (input.minWalkabilityIndex !== undefined && !covered.some((m) => m.homesWithWalkability)) {
      return {
        ...common,
        status: "unverifiable",
        total: null,
        message: "EPA area scores are unavailable for these markets.",
      };
    }
    const requiresFacts =
      input.hasPool !== undefined ||
      input.hasCooling !== undefined ||
      input.minGarageSpaces !== undefined ||
      input.withPropertyRecord;
    if (
      (requiresFacts && !covered.some((m) => m.propertyRecords)) ||
      (input.nearby.some((n) => n.importance === "required") && !covered.some((m) => m.homesWithNearbyPlaces))
    ) {
      return {
        ...common,
        status: "unverifiable",
        total: null,
        message: "Missing property or neighborhood evidence for this requirement in the selected markets.",
      };
    }
    const result = await this.backend.findCandidates({ ...input, cities: covered });
    const homes = result.homes.map((h) => explain(h, input));
    const message = result.total
      ? `${result.total} matches in the partial index. Availability may have changed.`
      : "No verified matches in this partial index. Missing values cannot satisfy requirements.";
    const caveat = requiresFacts
      ? ` Only ${covered.reduce((sum, m) => sum + m.propertyRecords, 0)} homes in the selected markets have property records. Missing facts stay unknown.`
      : "";
    const mapNote = input.nearby.length
      ? " Partial OpenStreetMap sample. Straight-line distances only. Routes and access unverified."
      : "";
    return {
      ...common,
      status: result.total ? "matches" : "empty",
      total: result.total,
      homes,
      message:
        message +
        caveat +
        mapNote +
        (input.preferWalkability || input.minWalkabilityIndex !== undefined
          ? " EPA scores describe Census block groups on a 1–20 scale."
          : ""),
    };
  }
}
export type Results = Awaited<ReturnType<SearchService["search"]>>;
