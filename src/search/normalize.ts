import type { Criteria } from "./contracts.js";
import { definition, importanceLevels, type Field, type Rule } from "./fields.js";

// Older MCP clients can still send the original named filters. Resolve those
// once at the boundary, so they share comparisons, coverage and explanations.
const aliases = {
  minPrice: ["price", "gte"],
  maxPrice: ["price", "lte"],
  propertyType: ["propertyType", "eq"],
  minBedrooms: ["bedrooms", "gte"],
  minBathrooms: ["bathrooms", "gte"],
  minSquareFootage: ["squareFootage", "gte"],
  maxSquareFootage: ["squareFootage", "lte"],
  minLotSize: ["lotSize", "gte"],
  minYearBuilt: ["yearBuilt", "gte"],
  maxYearBuilt: ["yearBuilt", "lte"],
  maxMonthlyHoa: ["monthlyHoa", "lte"],
  hasPool: ["pool", "eq"],
  hasCooling: ["cooling", "eq"],
  minGarageSpaces: ["garageSpaces", "gte"],
  minWalkabilityIndex: ["walkability", "gte"],
} as const satisfies Record<string, [Field, Rule["operator"]]>;
export function expandedRules(input: Criteria): Rule[] {
  const rules = [...input.criteria];
  for (const key of Object.keys(aliases) as (keyof typeof aliases)[]) {
    const value = input[key];
    const [field, operator] = aliases[key];
    if (value !== undefined) rules.push({ field, operator, value, importance: "required" });
  }
  for (const { field, target, importance, proxyFor } of input.preferences)
    rules.push({ field, operator: "gte", value: target, importance, ...(proxyFor ? { proxyFor } : {}) });
  for (const place of input.nearby)
    rules.push({
      field: place.category,
      operator: "lte",
      value: place.maxMiles,
      importance: place.importance,
    });
  if (input.preferWalkability)
    rules.push({ field: "walkability", operator: "higher", importance: input.preferWalkability });

  return rules;
}

export function withRules(input: Criteria, rules: Rule[]): Criteria {
  const next = { ...input, offset: 0, criteria: rules, preferences: [], nearby: [] };
  delete next.preferWalkability;
  for (const key of Object.keys(aliases) as (keyof typeof aliases)[]) delete next[key];
  return next;
}

// A target contributes once, even if ChatGPT sends both input formats.
// Required wins, then the strongest preference. Keep any proxy disclosure.
export function rulesFor(input: Criteria): Rule[] {
  const targets = new Map<string, Rule>();
  for (const rule of expandedRules(input)) {
    const key = JSON.stringify([rule.field, rule.operator, rule.value]);
    const prior = targets.get(key);
    if (!prior) {
      targets.set(key, { ...rule });
      continue;
    }
    if (importanceLevels.indexOf(rule.importance) < importanceLevels.indexOf(prior.importance))
      prior.importance = rule.importance;
    if (rule.proxyFor) prior.proxyFor = rule.proxyFor;
  }
  return [...targets.values()];
}

export function requiredConflict(rules: Rule[]) {
  const required = rules.filter((r) => r.importance === "required");
  for (const field of new Set(required.map((r) => r.field))) {
    const group = required.filter((r) => r.field === field);
    const equals = group.filter((r) => r.operator === "eq");
    const minimum = Math.max(...group.filter((r) => r.operator === "gte").map((r) => Number(r.value)));
    const maximum = Math.min(...group.filter((r) => r.operator === "lte").map((r) => Number(r.value)));
    const exact = equals[0]?.value;
    if (
      (group.length > 1 && group.some((r) => r.operator === "unknown")) ||
      equals.length > 1 ||
      minimum > maximum ||
      (typeof exact === "number" && (exact < minimum || exact > maximum))
    )
      return `Conflicting required conditions for ${definition(field).label}. Review the bounds or remove one requirement.`;
  }
}
