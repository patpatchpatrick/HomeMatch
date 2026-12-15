import { expect, it } from "vitest";
import { parseRepliersSample } from "../src/providers/repliers-sample.js";

const example = {
  address: { city: "Austin", state: "TX", streetNumber: "123" },
  listPrice: 525000,
  details: { numBedrooms: 3, numGarageSpaces: 0, swimmingPool: null, description: "Omit remarks" },
  images: ["sample/IMG-test_0.jpg"],
  rooms: [{ description: "Omit room details" }],
  agents: [{ name: "Omit contact" }],
};

it("keeps only gallery fields and distinguishes zero from an unknown feature", () => {
  expect(parseRepliersSample({ unrecognizedParams: [], listings: [example] })).toStrictEqual([
    {
      sample: 1,
      city: "Austin",
      state: "TX",
      price: 525000,
      detail: { numBedrooms: 3, numGarageSpaces: 0, swimmingPool: null },
      images: ["sample/IMG-test_0.jpg"],
      rooms: 1,
    },
  ]);
});

it.each(["live/IMG-test.jpg", "sample/../IMG-test.jpg", "https://example.org/photo.jpg"])(
  "rejects a photo outside the sample path (%s)",
  (path) => {
    expect(() => parseRepliersSample({ unrecognizedParams: [], listings: [{ ...example, images: [path] }] })).toThrow();
  },
);

it("rejects ignored filters and listings from outside Austin", () => {
  expect(() => parseRepliersSample({ unrecognizedParams: ["city"], listings: [example] })).toThrow();
  const otherCity = { ...example, address: { city: "Phoenix", state: "AZ" } };
  expect(() => parseRepliersSample({ unrecognizedParams: [], listings: [otherCity] })).toThrow();
});
