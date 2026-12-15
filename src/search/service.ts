import { suggestChanges, type Suggestion } from "./relaxation.js";
import { marketKey, type Market } from "../domain/property.js";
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
export function location(m: Market) {
  return m.city + ", " + m.state;
}
export function describeMarket(m: Market & { dataset: string }) {
  return location(m) + (m.dataset === "sample" ? " (simulated demo)" : "");
}
const list = (cities: Market[]) => cities.map(location).join(" / ");
export class SearchService {
  constructor(private readonly backend: PropertySearchBackend) {}
  async coverage() {
    const markets = await this.backend.coverage();
    return {
      markets,
      listingTypes: ["sale"],
      partial: true,
      imagery: markets.some((m) => m.streetPreviews > 0 || m.homesWithPhotos > 0),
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
    const parsed = criteria.parse(raw);
    const markets = await this.backend.coverage();
    const keys = new Set(parsed.cities.map(marketKey));
    const requested = markets.filter((m) => keys.has(marketKey(m)));
    // A search never ranks samples alongside real listings. Real markets take
    // priority for mixed requests unless the buyer chose the sample dataset.
    const dataset =
      parsed.dataset ??
      (requested.length && requested.every((m) => m.dataset === "sample") ? "sample" : "real");
    const input = { ...parsed, dataset };
    const covered = requested.filter((m) => m.dataset === dataset);
    const uncovered = input.cities.filter((m) => !covered.some((c) => marketKey(m) === marketKey(c)));
    const alternatives = markets
      .filter((m) => !covered.includes(m))
      .slice(0, 8)
      .map(({ city, state, dataset }) => ({ city, state, dataset }));
    const sample = covered.length > 0 && dataset === "sample";
    const note = sample ? "Repliers demo with simulated listings." : "";
    const missing = uncovered.length ? "Could not search " + list(uncovered) + " in this dataset. " : "";
    const offer =
      uncovered.length && alternatives.length
        ? " Available separately — " + alternatives.map(describeMarket).join(" / ") + "."
        : "";
    const common = {
      criteria: input,
      disclosure: note,
      covered,
      uncovered,
      alternatives,
      partial: true,
      homes: [] as ReturnType<typeof explain>[],
      suggestions: [] as Suggestion[],
    };
    const unsupported = [
      ...input.unsupportedRequirements,
      ...(input.listingType === "rental" ? ["rental listings"] : []),
    ];
    const limitation = unsupported.length ? "Unable to verify " + unsupported.join(", ") + "." : "";
    if (!covered.length)
      return {
        ...common,
        status: "uncovered",
        total: null,
        message: (
          missing.trimEnd() +
          (markets.length ? "" : " No markets have been indexed yet.") +
          (limitation ? " " + limitation : "") +
          offer
        ).trim(),
      };
    const prefix =
      (note ? note + " " : "") + (uncovered.length ? "Searched only " + list(covered) + ". " + missing : "");
    const unknown = (reason: string) => ({
      ...common,
      status: "unverifiable",
      total: null,
      message: prefix + reason + offer,
    });
    if (unsupported.length) return unknown(limitation);
    if (input.maxMonthlyHoa !== undefined && !covered.some((m) => m.homesWithMonthlyHoa))
      return unknown("Monthly HOA fees are unverified in the searched markets.");
    if (input.minWalkabilityIndex !== undefined && !covered.some((m) => m.homesWithWalkability))
      return unknown("EPA area scores are unavailable in the searched markets.");
    const requiresFacts =
      input.hasPool !== undefined ||
      input.hasCooling !== undefined ||
      input.minGarageSpaces !== undefined ||
      input.withPropertyRecord;
    if (requiresFacts && !covered.some((m) => m.propertyRecords))
      return unknown("Pool, garage and cooling records are unavailable in the searched markets.");
    if (
      input.nearby.some((n) => n.importance === "required") &&
      !covered.some((m) => m.homesWithNearbyPlaces)
    )
      return unknown("Nearby destinations are unverified in the searched markets.");
    if (input.withStreetPreview && !covered.some((m) => m.streetPreviews))
      return unknown("No reviewed Street View embeds in the searched markets.");
    const query = { ...input, cities: covered.map(({ city, state }) => ({ city, state })) };
    const result = await this.backend.findCandidates(query);
    const homes = result.homes.map((h) => explain(h, input));
    const suggestions = result.total ? [] : await suggestChanges(this.backend, input, query);
    const text = result.total
      ? result.total +
        (sample ? " sample" : "") +
        (result.total === 1 ? " match" : " matches") +
        (sample ? "." : " in this partial index. Availability may have changed.")
      : "No verified matches in this partial index. Missing facts cannot satisfy requirements. " +
        (suggestions.length
          ? suggestions
              .map((s) => s.label + " for " + s.total + (s.total === 1 ? " match." : " matches."))
              .join(" ")
          : "Try changing one requirement or choosing another market.");
    const caveat = requiresFacts
      ? ` Feature records cover ${covered.reduce((sum, m) => sum + m.propertyRecords, 0)} of ${covered.reduce((sum, m) => sum + m.count, 0)} indexed homes. Missing facts stay unknown.` +
        (input.hasPool ? " Pool access and privacy are unverified." : "")
      : "";
    const mapNote = input.nearby.length
      ? " Partial OpenStreetMap sample. Straight-line distances only. Routes and access unverified."
      : "";
    const epa =
      input.preferWalkability || input.minWalkabilityIndex !== undefined
        ? " EPA scores describe Census block groups on a 1–20 scale."
        : "";
    const prefs = input.unsupportedPreferences.length
      ? " Unable to rank by " + input.unsupportedPreferences.join(", ") + "."
      : "";
    return {
      ...common,
      suggestions,
      status: result.total ? "matches" : "empty",
      total: result.total,
      homes,
      message: prefix + text + caveat + mapNote + epa + prefs + offer,
    };
  }
}
export type Results = Awaited<ReturnType<SearchService["search"]>>;
