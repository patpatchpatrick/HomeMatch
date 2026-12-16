import type { Criteria } from "./schema.js";
import type { FieldCoverage, PropertySearchBackend, Query } from "./contracts.js";
import { definition, type Rule } from "./fields.js";
import { rulesFor, withRules } from "./normalize.js";

export type Suggestion = { label: string; criteria: Criteria; total: number; review?: boolean };

export function missingFact(rule: Rule) {
  const spec = definition(rule.field);
  if (spec.kind === "distance") return "Distance to a " + spec.label.toLowerCase();
  if (rule.field === "bedrooms") return "Bedroom count";
  if (rule.field === "bathrooms") return "Bathroom count";
  if (rule.field === "garageSpaces") return "Garage space count";
  return spec.label + (spec.kind === "boolean" ? " status" : "");
}
export function reviewUnknown(
  input: Criteria,
  rules: Rule[],
  coverage: FieldCoverage[],
  total: number,
): Suggestion[] {
  return coverage
    .flatMap((c, i) => {
      if (!c.unknown || c.importance !== "required" || c.operator === "unknown") return [];
      if (total && c.known > c.unknown && definition(c.field).kind === "number") return [];
      if (rules.some((r, j) => j !== i && r.field === c.field && r.importance === "required")) return [];
      const next = rules.map(
        (rule, j): Rule =>
          i === j ? { field: rule.field, operator: "unknown", importance: "required" } : rule,
      );
      const label = `Show ${c.unknown} ${c.unknown === 1 ? "home" : "homes"} with unknown ${missingFact(c).toLowerCase()}`;
      return [{ review: true, label, total: c.unknown, criteria: withRules(input, next) }];
    })
    .slice(0, 2);
}

export async function suggestChanges(
  backend: PropertySearchBackend,
  input: Criteria,
  query: Query,
  coverage: FieldCoverage[],
) {
  const suggestions: Suggestion[] = [];
  const trials: [string, Criteria][] = [];
  for (const [i, r] of query.rules.entries()) {
    if (r.importance !== "required" || typeof r.value !== "number") continue;
    const change = (value: number) =>
      withRules(
        input,
        query.rules.map((rule, j) => (i === j ? { ...rule, value } : rule)),
      );
    if (r.field === "price" && r.operator === "lte" && r.value <= 99950000)
      trials.push([
        "Raise budget by $50,000",
        input.maxPrice === r.value && i >= input.criteria.length
          ? { ...input, maxPrice: r.value + 50000 }
          : change(r.value + 50000),
      ]);
    if (r.field === "bedrooms" && r.operator === "gte" && r.value > 1)
      trials.push(["Try " + (r.value - 1) + "+ bedrooms", change(r.value - 1)]);
    if (definition(r.field).kind === "distance" && r.value < 2) {
      const miles = Math.min(2, r.value + 0.5);
      trials.push([`Try a ${r.field} within ${miles} miles`, change(miles)]);
    }
  }
  if (input.radius && input.radius.miles <= 195)
    trials.push([
      "Expand radius by 5 miles",
      { ...input, radius: { ...input.radius, miles: input.radius.miles + 5 } },
    ]);
  for (const [label, trial] of trials.slice(0, 4)) {
    const check = await backend.findCandidates({
      ...trial,
      cities: query.cities,
      rules: rulesFor(trial),
      offset: 0,
      limit: 1,
    });
    if (check.total) suggestions.push({ label, criteria: { ...trial, offset: 0 }, total: check.total });
    if (suggestions.length === 2) break;
  }
  // Recount after removing a requirement. Price views may further narrow eligible homes.
  for (const [i, c] of coverage.entries()) {
    if (suggestions.length >= 2) break;
    if (c.importance !== "required" || !c.confirmedFailures) continue;
    if (definition(c.field).kind !== "boolean" && c.field !== "garageSpaces") continue;
    const rules = query.rules.filter((_, j) => i !== j);
    const total =
      query.sort !== "relevance" && !query.includeAllByPrice && rules.some((r) => r.importance !== "required")
        ? (await backend.findCandidates({ ...query, rules, offset: 0, limit: 1 })).total
        : c.otherwiseEligible;
    if (total)
      suggestions.push({
        label: "Search without the " + definition(c.field).label.toLowerCase() + " requirement",
        criteria: withRules(input, rules),
        total,
      });
  }
  return suggestions;
}
