import { definition, describeRule, formatValue, type Rule } from "../../src/search/fields.js";
import type { Results } from "../../src/search/service.js";

export type ResultHome = Results["homes"][number];
export const date = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });

export type FitMode = "requirements" | "preferences" | "review";

// Only an exact result can inherit full credit from the required filters.
// SQL continues to return a null preference score when there is nothing to rank.
export function fitMode({
  status,
  appliedCriteria,
  criteria,
}: Pick<Results, "status" | "appliedCriteria" | "criteria">): FitMode {
  if (status !== "matches" || appliedCriteria.some((r) => r.operator === "unknown")) return "review";
  if (criteria.unsupportedPreferences.length || appliedCriteria.some((r) => r.importance !== "required"))
    return "preferences";
  return "requirements";
}

// Classify before formatting. Never round across a band boundary or up to 100.
export function fitDisplay(
  score: number | null | undefined,
  coverage: number | null | undefined,
  mode: FitMode,
) {
  if (mode === "requirements") return { label: "Full match", tone: "excellent", number: 100 };
  if (
    mode === "review" ||
    score == null ||
    !Number.isFinite(coverage) ||
    !Number.isFinite(score) ||
    score < 0 ||
    score > 1 ||
    coverage == null ||
    !(coverage > 0 && coverage <= 1)
  )
    return { label: "Unverified", tone: "neutral", number: null };
  const [tone, label] =
    score >= 0.9
      ? ["excellent", "Excellent fit"]
      : score >= 0.75
        ? ["good", "Good fit"]
        : score >= 0.5
          ? ["partial", "Partial fit"]
          : ["low", "Low fit"];
  const upper = score >= 1 ? 100 : score >= 0.9 ? 99.9 : score >= 0.75 ? 89.9 : score >= 0.5 ? 74.9 : 49.9;
  return { label, tone, number: Math.min(upper, Math.round(score * 1000) / 10) };
}
export function criterionText(r: Rule) {
  if (r.operator === "higher" || r.operator === "unknown" || r.proxyFor || r.value === undefined)
    return describeRule(r);
  const spec = definition(r.field);
  const label = r.field === "pool" ? "Swimming pool" : spec.label;
  if (typeof r.value === "boolean") return r.value ? label : "No " + label.toLowerCase();
  if (typeof r.value === "string") return r.value;
  const value =
    spec.unit === "USD" && r.value % 1000 === 0 && r.value > 0
      ? "$" + r.value / 1000 + "k"
      : formatValue(r.field, r.value);
  if (spec.kind === "distance") return label + " within " + value;
  if (r.field === "bedrooms" || r.field === "bathrooms" || r.field === "garageSpaces") {
    const count = r.operator === "gte" ? value + "+" : (r.operator === "lte" ? "Up to " : "Exactly ") + value;
    return count + " " + (r.value === 1 ? label.slice(0, -1) : label).toLowerCase();
  }
  const prefix = r.operator === "gte" ? "At least " : r.operator === "lte" ? "Up to " : "Exactly ";
  if (r.field === "price") return prefix + value;
  if (r.field === "yearBuilt")
    return r.operator === "eq"
      ? "Built in " + value
      : "Built in " + value + (r.operator === "gte" ? " or later" : " or earlier");
  return label + " · " + prefix.toLowerCase() + value;
}
export function evidenceText(e: ResultHome["evidence"][number]) {
  if (e.actual === null) return e.explanation;
  if (e.field === "pool") return e.actual ? "Pool reported" : "No pool reported";
  if (typeof e.actual === "boolean")
    return definition(e.field).label + (e.actual ? " reported" : " absent on record");
  return e.explanation;
}
export function addressLines(h: Pick<ResultHome, "address" | "city" | "state" | "zipCode">) {
  const city = h.city + ", " + h.state + " " + h.zipCode;
  const end = ", " + city;
  return h.address.toLowerCase().endsWith(end.toLowerCase())
    ? [h.address.slice(0, -end.length), city]
    : [h.address];
}
