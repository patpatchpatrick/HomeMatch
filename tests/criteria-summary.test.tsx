import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import { criteria, type Criteria } from "../src/search/contracts.js";
import { rulesFor } from "../src/search/normalize.js";
import { CriteriaSummary } from "../widget/src/criteria-summary.js";

function render(input: Partial<Criteria>) {
  const current = criteria.parse({ cities: [{ city: "Austin", state: "TX" }], ...input });
  return renderToStaticMarkup(
    <CriteriaSummary
      result={{ criteria: { ...current, dataset: "sample" }, appliedCriteria: rulesFor(current) }}
    />,
  );
}

it("separates measurable preferences from unverified requests without counting proxies twice", () => {
  const html = render({
    maxPrice: 500000,
    hasPool: true,
    propertyType: "Single Family",
    preferences: [
      { field: "bedrooms", target: 3, importance: "medium", proxyFor: "office space" },
      { field: "lotSize", target: 6000, importance: "medium", proxyFor: "yard space" },
    ],
    unsupportedPreferences: ["Dedicated office", "Fenced yard"],
  });
  const [chips, notes] = html.split("<details");
  expect(chips).toMatch(
    /Must have.*Up to \$500k.*Single family.*Swimming pool.*Preferred.*3\+ bedrooms.*6,000\+ sq ft lot/,
  );
  expect(chips).not.toMatch(/proxy|Fenced yard|Dedicated office/);
  expect(notes).toContain("2 preferences couldn’t be evaluated");
  expect(notes).toContain("Dedicated office");
  expect(notes).toContain("Fenced yard");
  expect(notes).toContain("Lot size includes the house");
});

it("capitalizes unverified labels while preserving names, acronyms and numbers", () => {
  const html = render({
    unsupportedPreferences: ["fenced yard", "near South Congress", "EV charging", "24-hour gym"],
  });
  expect(html).toContain("Fenced yard");
  expect(html).toContain("Near South Congress");
  expect(html).toContain("EV charging");
  expect(html).toContain("24-hour gym");
});

it("keeps an interpretation available even when no preferences were excluded", () => {
  const html = render({
    preferences: [{ field: "yearBuilt", target: 2015, importance: "high", proxyFor: "less renovation" }],
  });
  expect(html).toContain("How we interpreted your search");
  expect(html).toContain("renovation needs");
  expect(html).not.toMatch(/couldn’t be evaluated|Must have/);
});

it("separates review-only fields and avoids empty groups or explanations", () => {
  expect(render({})).toBe("");
  const html = render({ criteria: [{ field: "pool", operator: "unknown", importance: "required" }] });
  expect(html).toMatch(/For review.*Pool unknown/);
  expect(html).not.toMatch(/Must have|Preferred|<details/);
  const single = render({ unsupportedPreferences: ["Quiet office"] });
  expect(single).toContain("1 preference couldn’t be evaluated");
  expect(single).not.toContain("How we interpreted");
});
