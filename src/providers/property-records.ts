import { z } from "zod";
import { FeedError } from "./contracts.js";

const text = z.string().trim().min(1).max(200);
const flags = z.object({
  pool: z.boolean().nullish(),
  poolType: text.nullish(),
  garage: z.boolean().nullish(),
  garageType: text.nullish(),
  garageSpaces: z.int().nonnegative().nullish(),
  cooling: z.boolean().nullish(),
  coolingType: text.nullish(),
  heating: z.boolean().nullish(),
  heatingType: text.nullish(),
  fireplace: z.boolean().nullish(),
  floorCount: z.number().nonnegative().nullish(),
});
const record = z.object({
  id: text,
  addressLine1: text,
  addressLine2: text.nullish(),
  city: text,
  state: text,
  zipCode: z.string().regex(/^\d{5}$/),
  features: flags.nullish(),
});
export const snapshot = z.object({
  source: z.literal("rentcast"),
  observedAt: z.iso.datetime(),
  received: z.int().min(0).max(500),
  records: z.array(record).max(500),
});
export type Snapshot = z.infer<typeof snapshot>;
export function normalizeRecords(raw: unknown, observedAt: string): Snapshot {
  const items = Array.isArray(raw) ? raw : [raw];
  if (items.length > 500) throw new FeedError("Unexpected response size");
  const results = items.map((item) => record.safeParse(item));
  const records = results.flatMap((r) => (r.success ? [r.data] : []));
  if (items.length && !records.length) throw new FeedError("No valid property records");
  if (new Set(records.map((r) => r.id)).size !== records.length) throw new FeedError("Duplicate IDs");
  return snapshot.parse({ source: "rentcast", received: items.length, observedAt, records });
}

export async function fetchRecords(
  key: string,
  target: { latitude: number; longitude: number } | { externalId: string },
) {
  const url = new URL("https://api.rentcast.io/v1/properties");
  if ("externalId" in target) {
    url.pathname += "/" + encodeURIComponent(target.externalId);
  } else {
    url.search = new URLSearchParams({
      latitude: String(target.latitude),
      longitude: String(target.longitude),
      radius: "0.35",
      propertyType: "Single Family",
      bedrooms: "3:4",
      limit: "500",
    }).toString();
  }
  const reply = await fetch(url, {
    headers: { "X-Api-Key": key, Accept: "application/json" },
    signal: AbortSignal.timeout(25000),
    redirect: "error",
  });
  if (!reply.ok) throw new FeedError("Property HTTP " + reply.status);
  const data = normalizeRecords(await reply.json(), new Date().toISOString());
  if ("externalId" in target && (data.records.length !== 1 || data.records[0]?.id !== target.externalId))
    throw new FeedError("Unexpected property ID");
  return data;
}
