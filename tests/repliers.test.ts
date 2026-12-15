import { normalizeAustin } from "../src/providers/repliers.js";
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
    expect(() =>
      parseRepliersSample({ unrecognizedParams: [], listings: [{ ...example, images: [path] }] }),
    ).toThrow();
  },
);

it("rejects ignored filters and listings from outside Austin", () => {
  expect(() => parseRepliersSample({ unrecognizedParams: ["city"], listings: [example] })).toThrow();
  const otherCity = { ...example, address: { city: "Phoenix", state: "AZ" } };
  expect(() => parseRepliersSample({ unrecognizedParams: [], listings: [otherCity] })).toThrow();
});

const request = { market: { city: "Austin", state: "TX" }, offset: 0, limit: 100 };
const row = {
  ...example,
  boardId: 1,
  mlsNumber: "TEST1",
  type: "Sale",
  class: "ResidentialProperty",
  status: "A",
  address: { ...example.address, zip: "78701", streetName: "Example", streetSuffix: "St" },
  map: { latitude: 30.2, longitude: -97.7 },
  lot: { squareFeet: 8000.5 },
  details: {
    ...example.details,
    style: "Single Family Residence",
    swimmingPool: "See Remarks",
    sqft: "1500-2000",
    airConditioning: "None",
  },
  images: [...example.images, ...example.images, "https://example.org/tracking.jpg"],
};
it("normalizes only supported dwellings and keeps missing or ambiguous facts unknown", () => {
  const page = normalizeAustin(
    {
      page: 1,
      count: 5,
      unrecognizedParams: [],
      listings: [
        row,
        row,
        { ...row, details: { style: "Lot" } },
        { ...row, status: "U" },
        { ...row, map: null },
      ],
    },
    request,
  );
  expect(page.records).toHaveLength(1);
  expect(page.skipped).toMatchObject({ invalid: 1, duplicate: 1, unsupportedType: 1, inactive: 1 });
  const home = page.records[0]!;
  expect(home.home).toMatchObject({ lotSize: 8000, squareFootage: null, bedrooms: 3 });
  expect(home.facts).toMatchObject({ cooling: false, garageSpaces: 0, garage: false });
  expect(home.facts?.pool).toBeUndefined();
  expect(home.photos).toHaveLength(1);
  expect(home.photos![0]!.url).toBe("https://cdn.repliers.io/sample/IMG-test_0.jpg?class=medium");
  expect(JSON.stringify(home)).not.toMatch(/Omit|tracking/);
});
it("rejects ignored filters and out-of-order pages before upserts", () => {
  const data = { page: 1, count: 1, unrecognizedParams: [], listings: [row] };
  expect(() => normalizeAustin({ ...data, unrecognizedParams: ["city"] }, request)).toThrow();
  expect(() => normalizeAustin({ ...data, page: 2 }, request)).toThrow();
});
