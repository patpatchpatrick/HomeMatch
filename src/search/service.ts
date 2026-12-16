import { missingFact, reviewUnknown, suggestChanges, type Suggestion } from "./relaxation.js";
import { marketKey, type Market } from "../domain/property.js";
import { criteria, type Ranked, type FieldCoverage, type PropertySearchBackend } from "./contracts.js";
import { definition, describeRule, formatValue, weights, type Rule, type Destination } from "./fields.js";
import { rulesFor } from "./normalize.js";
import {
  buildComparison,
  comparisonInput,
  suggestComparison,
  type ComparisonSuggestion,
} from "./comparison.js";
import { areaContext } from "./area.js";

function explain({ evaluations, ...home }: Ranked, rules: Rule[], includeRequired = false) {
  let known = 0,
    total = 0;
  const evidence = rules
    .map((rule, i) => {
      const { actual, satisfaction } = evaluations[i]!;
      const weight = rule.importance === "required" ? 0 : weights[rule.importance];
      total += weight;
      if (actual !== null) known += weight;
      const spec = definition(rule.field);
      const state =
        actual === null
          ? "unknown"
          : rule.operator === "higher"
            ? "graded"
            : satisfaction === 1
              ? "met"
              : "unmet";
      const place = spec.kind === "distance" ? home.nearby[rule.field as Destination] : null;
      const explanation =
        actual === null
          ? missingFact(rule) + " unknown"
          : place
            ? `${place.name} · ${place.miles.toFixed(2)} mi straight-line (${describeRule(rule)})`
            : rule.operator === "higher"
              ? `EPA area index · ${actual}/20 · higher preferred`
              : spec.kind === "boolean"
                ? `${spec.label} recorded · ${formatValue(rule.field, actual)}`
                : `${describeRule(rule)} · recorded ${formatValue(rule.field, actual)}`;
      return { field: rule.field, actual, satisfaction, state, weight, explanation };
    })
    .filter(
      (e) => includeRequired || e.weight || definition(e.field).kind === "distance" || e.state === "unknown",
    );
  return { ...home, area: areaContext(home), evidence, evidenceCoverage: total ? known / total : null };
}

function coverageText(coverage: FieldCoverage[], total: number) {
  return coverage
    .filter((c) => c.unknown && c.operator !== "unknown")
    .sort((a, b) => b.unknown / b.otherwiseEligible - a.unknown / a.otherwiseEligible)
    .slice(0, 3)
    .map((c) => {
      const fact = missingFact(c);
      if (!total && c.importance === "required" && c.unknown === c.otherwiseEligible)
        return ` ${c.unknown} ${c.unknown === 1 ? "home meets" : "homes meet"} your other requirements. ${fact} is unknown for ${c.unknown === 1 ? "that home" : "all of them"}.`;
      const scope = c.importance === "required" ? " meeting the other requirements" : "";
      return ` ${fact[0]!.toUpperCase() + fact.slice(1)} is unknown for ${c.unknown} of ${c.otherwiseEligible} ${c.otherwiseEligible === 1 ? "home" : "homes"}${scope}.`;
    })
    .join("");
}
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
  private async run(parsed: ReturnType<typeof criteria.parse>, propertyIds?: string[]) {
    const markets = await this.backend.coverage();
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
    const {
      homes: rows,
      fieldCoverage,
      total,
      unresolved,
      priceFit,
    } = await this.backend.findCandidates(query, propertyIds);
    if (!propertyIds && total > 0 && input.offset >= total)
      return {
        ...common,
        status: "page_out_of_range",
        total,
        fieldCoverage,
        unresolved,
        priceFit,
        message:
          prefix +
          `This page is beyond the ${total} results. Restart at page one with the same filters (offset 0).` +
          offer,
      };
    if (!total && priceFit?.eligible) {
      const n = priceFit.eligible;
      const reason =
        priceFit.unverified === n
          ? "The available data can't verify any of your preferences."
          : "We couldn't confirm a preference match.";
      return {
        ...common,
        status: "no_preference_matches",
        total,
        fieldCoverage,
        unresolved,
        priceFit,
        message:
          prefix +
          `${n} ${n === 1 ? "home meets" : "homes meet"} your requirements. ${reason} You can still view ${n === 1 ? "that home" : "all " + n + " homes"} by price.` +
          offer,
      };
    }
    const homes = rows.map((h) => explain(h, rules, !!propertyIds));
    const review = rules.some((r) => r.operator === "unknown");
    const unavailable = rules.some((r) => {
      if (r.importance !== "required" || r.operator === "unknown") return false;
      if (r.field === "monthlyHoa") return !covered.some((m) => m.homesWithMonthlyHoa);
      if (r.field === "walkability") return !covered.some((m) => m.homesWithWalkability);
      return covered.every((market) => market.knownByField[r.field] === 0);
    });
    const suggestions = review ? [] : reviewUnknown(input, rules, fieldCoverage, total);
    if (!propertyIds && !total && !review && !unavailable)
      suggestions.unshift(...(await suggestChanges(this.backend, input, query, fieldCoverage)));
    const status = review
      ? "unknown_only"
      : total
        ? "matches"
        : unavailable
          ? "unverifiable"
          : unresolved
            ? "insufficient_evidence"
            : "empty";
    let text = review
      ? `${total} ${total === 1 ? "home" : "homes"} for review only. The missing facts remain unverified.`
      : total
        ? `${total}${sample ? " sample" : ""} ${total === 1 ? "match" : "matches"}${sample || dataset === "fixture" ? "." : " in this partial index. Availability may have changed."}`
        : unavailable
          ? "A required field is unavailable in the searched markets."
          : "No verified matches in this partial index.";
    if (priceFit && priceFit.positive < priceFit.eligible) {
      text += ` ${priceFit.positive} of ${priceFit.eligible} eligible homes earned preference points.`;
      if (priceFit.unverified) text += ` All preference data is missing for ${priceFit.unverified}.`;
      text += input.includeAllByPrice
        ? " Showing all eligible homes by price."
        : " Sorting only homes with preference points by price.";
    }
    if (!review) text += coverageText(fieldCoverage, total);
    if (
      !total &&
      unresolved &&
      !fieldCoverage.some((c) => c.importance === "required" && c.unknown) &&
      !review
    )
      text += ` ${unresolved} ${unresolved === 1 ? "home has" : "homes have"} missing information for multiple requirements.`;
    if (!total && !review && !suggestions.length && !unresolved)
      text += " Try changing one requirement or choosing another market.";
    for (const suggestion of suggestions)
      text +=
        " " +
        suggestion.label +
        (suggestion.review
          ? "?"
          : " for " + suggestion.total + (suggestion.total === 1 ? " match." : " matches."));
    if (total && rules.some((r) => r.field === "pool" && r.value === true))
      text += " Pool access and privacy are unverified.";
    if (rules.some((r) => definition(r.field).kind === "distance"))
      text += " Partial OpenStreetMap sample. Straight-line distances only. Routes and access unverified.";
    if (rules.some((r) => r.field === "walkability"))
      text += " EPA scores describe Census block groups on a 1–20 scale.";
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
