import type { Criteria, PropertySearchBackend } from "./contracts.js";
export type Suggestion = { label: string; criteria: Criteria; total: number };

export async function suggestChanges(backend: PropertySearchBackend, input: Criteria, query: Criteria) {
  const suggestions: Suggestion[] = [];
  // Test a bounded set of single changes. Never apply one automatically.
  const trials: [string, Partial<Criteria>][] = [];
  if (input.maxPrice != null && input.maxPrice <= 99950000)
    trials.push(["Raise budget by $50,000", { maxPrice: input.maxPrice + 50000 }]);
  if (input.minBedrooms && input.minBedrooms > 1)
    trials.push(["Try " + (input.minBedrooms - 1) + "+ bedrooms", { minBedrooms: input.minBedrooms - 1 }]);
  if (input.radius && input.radius.miles <= 195)
    trials.push(["Expand radius by 5 miles", { radius: { ...input.radius, miles: input.radius.miles + 5 } }]);
  const place = input.nearby.find((n) => n.importance === "required");
  if (place)
    trials.push([
      "Prefer a nearby " + place.category + " instead",
      { nearby: input.nearby.map((n) => (n === place ? { ...n, importance: "high" } : n)) },
    ]);

  if (input.hasPool !== undefined) trials.push(["Remove the pool requirement", { hasPool: undefined }]);
  if (input.minGarageSpaces) trials.push(["Remove the garage minimum", { minGarageSpaces: undefined }]);
  if (input.hasCooling !== undefined)
    trials.push(["Remove the cooling requirement", { hasCooling: undefined }]);
  for (const [label, patch] of trials.slice(0, 4)) {
    const check = await backend.findCandidates({ ...query, ...patch, offset: 0, limit: 1 });
    if (check.total)
      suggestions.push({ label, criteria: { ...input, ...patch, offset: 0 }, total: check.total });
    if (suggestions.length === 2) break;
  }

  return suggestions;
}
