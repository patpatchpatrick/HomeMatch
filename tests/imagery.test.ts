import { expect, test } from "vitest";
import { aerialUrl, comparison, googleEmbed } from "../src/enrichment/imagery-options.js";
import { matchesReview, type Site } from "../src/enrichment/imagery-sample.js";

const site: Site = { city: "Phoenix", sample: 3, latitude: 33.5, longitude: -112 };
const embed = "https://www.google.com/maps/embed?pb=!example";

test("an unreviewed sample loses both historical street views but keeps its own area links", () => {
  const result = comparison(site, matchesReview([site]), embed);
  expect(result.google).toBeNull();
  expect(result.street).toBeNull();
  expect(new URL(result.map).searchParams.get("center")).toBe("33.5,-112");
  expect(new URL(result.mapillary).searchParams.has("pKey")).toBe(false);
});

test("only Google share embed URLs are accepted for reviewed samples", () => {
  expect(comparison(site, true, embed).google).toBe(embed);
  expect(googleEmbed("https://www.google.com.example.org/maps/embed?pb=!example")).toBeNull();
  expect(googleEmbed(embed + "&key=example")).toBeNull();
  expect(googleEmbed(undefined)).toBeNull();
});

test("the aerial uses a centered 3:2 bounding box in projected meters", () => {
  const params = new URL(aerialUrl(site)).searchParams;
  const box = params.get("bbox")!.split(",").map(Number);
  const [west, south, east, north] = box as [number, number, number, number];
  const r = 6378137;
  expect((east - west) / (north - south)).toBeCloseTo(1.5, 3);
  expect((((east + west) / 2 / r) * 180) / Math.PI).toBeCloseTo(site.longitude, 6);
  expect((Math.atan(Math.sinh((south + north) / 2 / r)) * 180) / Math.PI).toBeCloseTo(site.latitude, 6);
  expect(params.get("bboxSR")).toBe("3857");
});
