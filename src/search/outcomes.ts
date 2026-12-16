import type { Coverage, PriceFit } from "./contracts.js";
import type { Rule } from "./fields.js";

export function missingRequiredField(rules: Rule[], covered: Coverage[]) {
  return rules.some((r) => {
    if (r.importance !== "required" || r.operator === "unknown") return false;
    if (r.field === "monthlyHoa") return !covered.some((m) => m.homesWithMonthlyHoa);
    if (r.field === "walkability") return !covered.some((m) => m.homesWithWalkability);
    return covered.every((market) => market.knownByField[r.field] === 0);
  });
}

export function classifyPage(
  page: { total: number; unresolved: number; priceFit: PriceFit | null },
  offset: number,
  review: boolean,
  unavailable: boolean,
) {
  if (page.total > 0 && offset >= page.total) return "page_out_of_range";
  if (!page.total && page.priceFit?.eligible) return "no_preference_matches";
  if (review) return "unknown_only";
  if (page.total) return "matches";
  if (unavailable) return "unverifiable";
  return page.unresolved ? "insufficient_evidence" : "empty";
}
