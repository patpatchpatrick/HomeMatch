import {
  definition,
  describeRule,
  formatValue,
  type Rule,
  type Destination,
} from "../../src/search/fields.js";
import type { Results } from "../../src/search/service.js";

export const priorities = {
  required: "Must have",
  high: "Strong preference",
  medium: "Preference",
  low: "Nice to have",
};

export type ResultHome = Results["homes"][number] & { streetTicket?: string };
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
  if (r.operator === "higher" || r.operator === "unknown" || r.value === undefined) return describeRule(r);
  const spec = definition(r.field);
  const label = r.field === "pool" ? "Swimming pool" : spec.label;
  if (typeof r.value === "boolean") return r.value ? label : "No " + label.toLowerCase();
  if (r.field === "propertyType" && r.value === "Single Family") return "Single family";
  if (typeof r.value === "string") return r.value;
  if (r.field === "lotSize" && r.operator === "gte") return r.value.toLocaleString("en-US") + "+ sq ft lot";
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
type Evidence = ResultHome["evidence"][number];

// Returned homes passed every hard filter except that an explicit review
// selects missing facts. Soft outcomes come directly from the search service.
export function factOutcomes(
  field: Rule["field"],
  rules: Rule[],
  evidence: Pick<Evidence, "field" | "weight" | "state">[],
) {
  const prefs = evidence.filter((e) => e.field === field && e.weight > 0);
  let next = 0;
  return rules
    .filter((r) => r.field === field)
    .map((rule) => {
      const state =
        rule.operator === "unknown"
          ? "unknown"
          : rule.importance === "required"
            ? "met"
            : (prefs[next++]?.state ?? "unknown");
      return { rule, state };
    });
}

export function preferenceSummary(prefs: Pick<Evidence, "state">[]) {
  const matched = prefs.filter((e) => e.state === "met").length;
  const unknown = prefs.filter((e) => e.state === "unknown").length;
  const scaled = prefs.filter((e) => e.state === "graded").length;
  // A continuous EPA score has no pass/fail threshold.
  const binary = prefs.length - scaled;
  return [
    binary && `${matched} of ${binary} matched`,
    unknown && `${unknown} unknown`,
    scaled && `${scaled} scaled`,
  ]
    .filter(Boolean)
    .join(" · ");
}

export function actualFact(e: Pick<Evidence, "field" | "actual">, nearby: ResultHome["nearby"]) {
  const spec = definition(e.field);
  if (e.actual === null) return { value: spec.kind === "distance" ? "Distance unknown" : "Unknown" };
  if (spec.kind === "distance" && typeof e.actual === "number")
    return { value: e.actual.toFixed(2) + " mi", place: nearby[e.field as Destination]?.name };
  if (e.field === "pool") return { value: e.actual ? "Pool reported" : "No pool recorded" };
  if (e.field === "walkability" && typeof e.actual === "number")
    return { value: Number(e.actual.toFixed(2)) + " / 20" };
  if (e.field === "photos") return { value: e.actual ? "Photos available" : "No listing photos" };
  if (typeof e.actual === "boolean") return { value: e.actual ? "Reported" : "Recorded as absent" };
  return { value: formatValue(e.field, e.actual) };
}

export function addressLines(h: Pick<ResultHome, "address" | "city" | "state" | "zipCode">) {
  const city = h.city + ", " + h.state + " " + h.zipCode;
  const end = ", " + city;
  return h.address.toLowerCase().endsWith(end.toLowerCase())
    ? [h.address.slice(0, -end.length), city]
    : [h.address];
}

export const money = (n: number | null) =>
  n === null
    ? "Price unavailable"
    : n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
