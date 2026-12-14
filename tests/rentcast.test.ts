import { expect, test } from "vitest";
import { normalizePage, saleUrl } from "../src/providers/rentcast.js";
const request = { market: { city: "Phoenix", state: "AZ" }, limit: 5, offset: 0 };
const valid = {
  ...request.market,
  id: "fixture",
  formattedAddress: "Fixture",
  addressLine1: "Fixture",
  zipCode: "85001",
  latitude: 33.45,
  longitude: -112.07,
  propertyType: "Single Family",
  bathrooms: 2.5,
  listingAgent: { email: "private" },
  status: "Active",
  listingType: "Standard",
  price: 500000,
};
test("retains only residential sales in the requested market and strips private fields", () => {
  const result = normalizePage(
    [
      valid,
      valid,
      { ...valid, city: "Mesa" },
      { ...valid, status: "Inactive" },
      { ...valid, propertyType: "Land" },
    ],
    request,
  );
  expect(result).toMatchObject({
    received: 5,
    skipped: { invalid: 0, duplicate: 1, inactive: 1, outsideMarket: 1, unsupportedType: 1 },
    nextOffset: 5,
    records: [
      {
        price: 500000,
        saleSubtype: "standard",
        hoaFee: null,
        home: { bathrooms: 2.5, bedrooms: null, yearBuilt: null, lotSize: null },
      },
    ],
  });
  expect(JSON.stringify(result)).not.toContain("private");
  expect(saleUrl(request).searchParams.get("status")).toBe("Active");
});
test("invalid pages cannot silently replace coverage", () => {
  expect(() => normalizePage({}, request)).toThrow();
  expect(() => normalizePage([{ ...valid, latitude: 999 }], request)).toThrow();
  expect(normalizePage([], request).nextOffset).toBeNull();
});

test("preserves sale subtypes without guessing from year or retaining unrecognized text", () => {
  const page = normalizePage(
    [
      { ...valid, listingType: "New Construction" },
      { ...valid, id: "other", listingType: "unknown subtype", yearBuilt: 2099 },
      { ...valid, latitude: 1000 },
    ],
    request,
  );
  expect(page.records.map((r) => r.saleSubtype)).toEqual(["new_construction", null]);
  expect(page.skipped.invalid).toBe(1);
  expect(JSON.stringify(page)).not.toContain("unknown subtype");
});
