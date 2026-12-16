import { missingFact, type Suggestion } from "./relaxation.js";
import type { FieldCoverage, Ranked, PriceFit, Query } from "./contracts.js";
import { definition, describeRule, formatValue, weights, type Rule, type Destination } from "./fields.js";
import { areaContext } from "./area.js";

export function explain({ evaluations, ...home }: Ranked, rules: Rule[], includeRequired = false) {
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

export function explainPage(
  input: Query,
  page: { total: number; fieldCoverage: FieldCoverage[]; priceFit: PriceFit | null; unresolved: number },
  status: string,
  suggestions: Suggestion[],
) {
  const { total, fieldCoverage, priceFit, unresolved } = page;
  const { rules, dataset } = input;
  const sample = dataset === "sample";
  const review = status === "unknown_only";
  const unavailable = status === "unverifiable";
  if (status === "page_out_of_range")
    return `This page is beyond the ${total} results. Restart at page one with the same filters (offset 0).`;
  if (status === "no_preference_matches" && priceFit) {
    const n = priceFit.eligible;
    const reason =
      priceFit.unverified === n
        ? "The available data can't verify any of your preferences."
        : "We couldn't confirm a preference match.";
    return `${n} ${n === 1 ? "home meets" : "homes meet"} your requirements. ${reason} You can still view ${n === 1 ? "that home" : "all " + n + " homes"} by price.`;
  }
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
  if (!total && unresolved && !fieldCoverage.some((c) => c.importance === "required" && c.unknown) && !review)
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

  return text;
}
