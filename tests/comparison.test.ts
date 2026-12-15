import { expect, test } from "vitest";
import { suggestComparison } from "../src/search/comparison.js";

const base = {
  homeNumber: 7,
  propertyId: "a",
  price: 425000,
  squareFootage: 1500,
  evidenceCoverage: 1,
  score: 0.7,
};
const second = { ...base, homeNumber: 8, propertyId: "b", price: 450000 };

test("a follow-up proposes a concrete trade-off with the page's own IDs and numbers", () => {
  const larger = { ...second, homeNumber: 9, propertyId: "c", squareFootage: 1690 };
  expect(suggestComparison([base, second, larger])).toMatchObject({
    homeNumbers: [7, 9],
    propertyIds: ["a", "c"],
    question: expect.stringContaining("$25,000 more"),
  });
  expect(suggestComparison([{ ...second, score: 1 }, base])?.question).toContain("higher preference fit");
});

test("missing evidence, missing prices, repeats and ties do not justify suggesting a pair", () => {
  for (const other of [
    second,
    { ...second, score: 1, evidenceCoverage: 0.8 },
    { ...second, price: null, score: 1 },
    { ...second, squareFootage: null },
    { ...second, propertyId: "a", squareFootage: 2000 },
  ]) {
    expect(suggestComparison([base, other])).toBeNull();
  }
});
