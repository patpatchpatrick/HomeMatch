import { z } from "zod";
import { criteria } from "./schema.js";
import { type Ranked } from "./contracts.js";
import { definition, type Destination, type Field, type Rule, weights } from "./fields.js";
import type { Results } from "./service.js";

export const comparisonInput = z.strictObject({
  propertyIds: z
    .array(z.uuid())
    .min(2)
    .max(3)
    .refine(
      (ids) => new Set(ids.map((id) => id.toLowerCase())).size === ids.length,
      "Choose distinct homes.",
    ),
  criteria: criteria.describe(
    "Copy the full search criteria from the original search, including sort and preferences.",
  ),
});

type Home = Results["homes"][number];
type Summary = Pick<Ranked, "price" | "squareFootage" | "homeNumber" | "propertyId" | "score"> & {
  evidenceCoverage: number | null;
};
export type ComparisonSuggestion = { propertyIds: string[]; homeNumbers: number[]; question: string };
const number = (n: number) => n.toLocaleString("en-US");
const dollars = (n: number) => "$" + number(n);
const name = (h: Summary) => "Home " + h.homeNumber;
const delta = (a: number | null, b: number | null) => (a == null || b == null ? null : a - b);

// Only propose an actual choice on this page. Do not infer an advantage from a missing fact.
export function suggestComparison(homes: Summary[]): ComparisonSuggestion | null {
  const first = homes[0];
  if (!first || first.price == null) return null;
  for (const other of homes.slice(1)) {
    if (other.price == null || other.price === first.price || other.propertyId === first.propertyId) continue;
    const [low, high] = first.price < other.price ? [first, other] : [other, first];
    const moreSpace = (delta(high.squareFootage, low.squareFootage) ?? 0) > 0;
    const moreFit =
      high.evidenceCoverage === 1 &&
      low.evidenceCoverage === 1 &&
      high.score != null &&
      low.score != null &&
      high.score > low.score;
    if (!moreSpace && !moreFit) continue;
    const gap = dollars(Math.abs(first.price - other.price));
    return {
      propertyIds: [first.propertyId, other.propertyId],
      homeNumbers: [first.homeNumber, other.homeNumber],
      question: `Compare homes ${first.homeNumber} and ${other.homeNumber}? ${name(high)} costs ${gap} more and ${moreFit ? "has a higher preference fit" : "has more living space"}.`,
    };
  }
  return null;
}

function takeaway(homes: Home[], fields: Field[]) {
  const lines: string[] = [];
  // Report extremes only if every value is observed and the leading value is unique.
  function spread(value: (h: Home) => number | null | undefined, high: boolean) {
    if (homes.some((h) => value(h) == null)) return;
    const sorted = [...homes].sort((a, b) => (high ? -1 : 1) * (value(a)! - value(b)!));
    const best = sorted[0]!,
      last = sorted.at(-1)!;
    if (value(best) === value(sorted[1]!)) return;
    return { best, last, difference: Math.abs(value(best)! - value(last)!) };
  }
  const price = spread((h) => h.price, false);
  const area = spread((h) => h.squareFootage, true);
  if (price && area && price.best === area.best && homes.length === 2)
    lines.push(
      `${name(price.best)} costs ${dollars(price.difference)} less and has ${number(area.difference)} sq ft more living space than ${name(price.last)}.`,
    );
  else if (price)
    lines.push(
      `${name(price.best)} costs ${dollars(price.difference)} less than ${name(price.last)}${homes.length === 3 ? ", the highest-priced option" : ""}.`,
    );
  const fit = spread(
    (h) =>
      h.evidenceCoverage === 1 && !h.evidence.some((e) => !e.weight && e.state === "unknown")
        ? h.score
        : null,
    true,
  );
  if (fit && fit.difference >= 0.001) lines.push(`${name(fit.best)} has the highest preference fit.`);
  for (const field of fields) {
    if (lines.length >= 2) break;
    if (definition(field).kind !== "distance") continue;
    const near = spread((h) => h.nearby[field as Destination]?.miles, false);
    if (near && near.difference >= 0.01)
      lines.push(
        `${name(near.best)} is closest to a mapped ${definition(field).label.toLowerCase()} (${near.best.nearby[field as Destination]!.miles.toFixed(2)} mi).`,
      );
  }
  if (lines.length < 2 && area && !(price && price.best === area.best && homes.length === 2))
    lines.push(
      `${name(area.best)} has ${number(area.difference)} sq ft more living space than ${name(area.last)}.`,
    );
  return lines.join(" ") || "The available price, size and preference data show no clear advantage.";
}

function priority(rule: Rule) {
  return rule.importance === "required" ? 0 : weights[rule.importance];
}

export function buildComparison(result: Results, ids: string[]) {
  if (!["matches", "unknown_only"].includes(result.status) || result.homes.length !== ids.length) return null;
  const byId = new Map(result.homes.map((h) => [h.propertyId, h]));
  const ordered = ids.map((id) => byId.get(id.toLowerCase())).filter((h) => h !== undefined);
  if (ordered.length !== ids.length || byId.size !== ids.length) return null;
  const base = ordered[0]!;
  const fields = [
    ...new Set([...result.appliedCriteria].sort((a, b) => priority(b) - priority(a)).map((r) => r.field)),
  ];
  const homes = ordered.map((h) => ({
    ...h,
    pricePerSqFt:
      h.price != null && h.squareFootage != null && h.squareFootage > 0
        ? Math.round(h.price / h.squareFootage)
        : null,
    priceDifference: delta(h.price, base.price),
    areaDifference: delta(h.squareFootage, base.squareFootage),
  }));
  return {
    kind: "comparison" as const,
    status: result.status,
    criteria: result.criteria,
    appliedCriteria: result.appliedCriteria,
    disclosure: result.disclosure,
    homes,
    priorityFields: fields,
    takeaway: takeaway(ordered, fields),
  };
}
export type Comparison = NonNullable<ReturnType<typeof buildComparison>>;
