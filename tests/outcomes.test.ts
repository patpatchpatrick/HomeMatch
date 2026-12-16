import { expect, test } from "vitest";
import { classifyPage } from "../src/search/outcomes.js";

test.each([
  [2, 0, 1, false, false, "matches"],
  [2, 2, 0, true, false, "page_out_of_range"],
  [0, 2, 0, true, true, "unknown_only"],
  [0, 0, 1, false, true, "unverifiable"],
  [0, 0, 1, false, false, "insufficient_evidence"],
  [0, 9, 0, false, false, "empty"],
] as const)(
  "classify %i results at offset %i with %i unknowns (review %s, unavailable %s) as %s",
  (total, offset, unresolved, review, unavailable, status) => {
    expect(classifyPage({ total, unresolved, priceFit: null }, offset, review, unavailable)).toBe(status);
  },
);
test("price-only exclusion takes precedence over evidence for other homes", () => {
  expect(
    classifyPage(
      { total: 0, unresolved: 1, priceFit: { eligible: 2, positive: 0, unverified: 2 } },
      0,
      false,
      false,
    ),
  ).toBe("no_preference_matches");
});
