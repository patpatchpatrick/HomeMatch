import { z } from "zod";
import { fieldNames } from "../search/fields.js";

// Validate what the two views need to render. Keep additive provider facts compatible.
const city = z.looseObject({ city: z.string(), state: z.string() });
const field = z.enum(fieldNames);
const home = z.looseObject({
  propertyId: z.uuid(),
  listingId: z.uuid(),
  homeNumber: z.int().positive(),
  address: z.string(),
  city: z.string(),
  state: z.string(),
  zipCode: z.string(),
  propertyType: z.string(),
  sample: z.boolean(),
  fixture: z.boolean().optional(),
  price: z.number().nullable(),
  photoCount: z.int().nonnegative(),
  score: z.number().nullable(),
  evidenceCoverage: z.number().nullable(),
  walkability: z.looseObject({ score: z.number() }).nullable(),
  latitude: z.number(),
  longitude: z.number(),
  ingestedAt: z.string(),
  area: z.looseObject({ summary: z.string().nullable() }),
  nearby: z.record(z.string(), z.looseObject({ miles: z.number(), name: z.string() })),
  evidence: z.array(z.looseObject({ field, weight: z.number(), state: z.string(), explanation: z.string() })),
});
const shared = {
  status: z.enum([
    "unknown_only",
    "matches",
    "page_out_of_range",
    "no_preference_matches",
    "insufficient_evidence",
    "uncovered",
    "unverifiable",
    "empty",
  ]),
  disclosure: z.string(),
  criteria: z.looseObject({ cities: z.array(city), sort: z.string(), limit: z.int(), offset: z.int() }),
  appliedCriteria: z.array(z.looseObject({ field, operator: z.string(), importance: z.string() })),
};
export const searchEnvelope = z.looseObject({
  ...shared,
  message: z.string(),
  total: z.int().nullable(),
  homes: z.array(home).max(12),
  covered: z.array(city.extend({ count: z.int() })),
  uncovered: z.array(city),
  alternatives: z.array(city),
  suggestions: z.array(z.looseObject({ label: z.string() })),
  fieldCoverage: z.array(z.looseObject({ field })),
});
export const comparisonEnvelope = z.looseObject({
  ...shared,
  kind: z.literal("comparison"),
  homes: z.array(home).min(2).max(3),
  priorityFields: z.array(field),
  takeaway: z.string(),
});
export const widgetMedia = z.object({
  galleries: z
    .record(z.string(), z.array(z.url({ protocol: /^https$/, hostname: /^cdn\.repliers\.io$/ })))
    .optional(),
  streetTickets: z.record(z.string(), z.string()).optional(),
});
