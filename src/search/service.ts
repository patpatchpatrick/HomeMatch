import { reviewUnknown, suggestChanges, type Suggestion } from "./relaxation.js";
import { marketKey, type Market } from "../domain/property.js";
import { criteria, type Criteria } from "./schema.js";
import { type Coverage, type FieldCoverage, type PropertySearchBackend } from "./contracts.js";
import { explain, explainPage } from "./explanations.js";
import { classifyPage, missingRequiredField } from "./outcomes.js";
import { rulesFor } from "./normalize.js";
import {
  buildComparison,
  comparisonInput,
  suggestComparison,
  type ComparisonSuggestion,
} from "./comparison.js";
import { areaContext } from "./area.js";

export function location(m: Market) {
  return m.city + ", " + m.state;
}
export function describeMarket(m: Market & { dataset: string }) {
  return (
    location(m) +
    (m.dataset === "fixture" ? " (synthetic fixtures)" : m.dataset === "sample" ? " (simulated demo)" : "")
  );
}
const list = (cities: Market[]) => cities.map(location).join(" / ");
function resolveCoverage(parsed: Criteria, markets: Coverage[]) {
  const keys = new Set(parsed.cities.map(marketKey));
  const requested = markets.filter((m) => keys.has(marketKey(m)));
  // A search never ranks samples alongside real listings. Real markets take
  // priority for mixed requests unless the buyer chose the sample dataset.
  const dataset =
    parsed.dataset ??
    (requested.length && requested.every((m) => m.dataset === requested[0]!.dataset)
      ? requested[0]!.dataset
      : "real");
  const input = { ...parsed, dataset };
  const covered = requested.filter((m) => m.dataset === dataset);
  const uncovered = input.cities.filter((m) => !covered.some((c) => marketKey(m) === marketKey(c)));
  const alternatives = markets
    .filter((m) => !covered.includes(m))
    .slice(0, 8)
    .map(({ city, state, dataset }) => ({ city, state, dataset }));
  const sample = covered.length > 0 && dataset === "sample";
  const note =
    dataset === "fixture"
      ? "Synthetic fixtures only. No real listings."
      : sample
        ? "Repliers demo with simulated listings."
        : "";
  const missing = uncovered.length ? "Could not search " + list(uncovered) + " in this dataset. " : "";
  const offer =
    uncovered.length && alternatives.length
      ? " Available separately — " + alternatives.map(describeMarket).join(" / ") + "."
      : "";

  return { input, covered, uncovered, alternatives, note, missing, offer };
}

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
    return this.run(criteria.parse(raw));
  }
  async compare(raw: unknown) {
    const { propertyIds, criteria: original } = comparisonInput.parse(raw);
    return buildComparison(await this.run(original, propertyIds), propertyIds);
  }
  private async run(parsed: Criteria, propertyIds?: string[]) {
    const markets = await this.backend.coverage();

    const { input, covered, uncovered, alternatives, note, missing, offer } = resolveCoverage(
      parsed,
      markets,
    );
    const rules = rulesFor(input);
    const common = {
      appliedCriteria: rules,
      comparisonSuggestion: null as ComparisonSuggestion | null,
      fieldCoverage: [] as FieldCoverage[],
      priceFit: null,
      unresolved: 0,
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
          (note ? note + " " : "") +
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
    if (input.withPropertyRecord && !covered.some((m) => m.propertyRecords))
      return unknown("Property records are unavailable in the searched markets.");
    if (input.withStreetPreview && !covered.some((m) => m.streetPreviews))
      return unknown("No reviewed Street View embeds in the searched markets.");
    const query = { ...input, rules, cities: covered.map(({ city, state }) => ({ city, state })) };

    const page = await this.backend.findCandidates(query, propertyIds);
    const { total, fieldCoverage, priceFit, unresolved } = page;
    const review = rules.some((rule) => rule.operator === "unknown");
    const unavailable = missingRequiredField(rules, covered);
    const status = classifyPage(page, propertyIds ? 0 : input.offset, review, unavailable);
    const homes = page.homes.map((home) => explain(home, rules, !!propertyIds));
    const suggestions =
      review || status === "page_out_of_range" || status === "no_preference_matches"
        ? []
        : reviewUnknown(input, rules, fieldCoverage, total);
    if (!propertyIds && (status === "empty" || status === "insufficient_evidence"))
      suggestions.unshift(...(await suggestChanges(this.backend, input, query, fieldCoverage)));
    const text = explainPage(query, page, status, suggestions);
    return {
      ...common,
      suggestions,
      status,
      total: status === "unverifiable" ? null : total,
      homes,
      comparisonSuggestion: !propertyIds && !review ? suggestComparison(homes) : null,
      unresolved,
      priceFit,
      fieldCoverage,
      message: prefix + text + offer,
    };
  }
}
export type Results = Awaited<ReturnType<SearchService["search"]>>;
