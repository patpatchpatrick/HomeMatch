import { expandedRules, requiredConflict, rulesFor } from "./normalize.js";
import { z } from "zod";
import { homeTypes } from "../domain/property.js";

import { destinations, fieldNames, definition, importanceLevels, maxRules, type Rule } from "./fields.js";

// Each branch is visible in MCP discovery. Never accept arbitrary operator/field combinations.
const comparisons = fieldNames.map((field) => {
  const spec = definition(field);
  const value =
    spec.kind === "choice"
      ? z.enum(spec.choices!)
      : spec.kind === "boolean"
        ? z.boolean()
        : (spec.integer ? z.int() : z.number()).min(spec.min!).max(spec.max!);
  const base = z.strictObject({
    field: z.literal(field),
    operator: z.enum(spec.operators.filter((op) => op !== "higher")),
    value,
    importance: z.enum(importanceLevels),
  });
  return (spec.proxy ? base.extend({ proxyFor: z.literal(spec.proxy).optional() }) : base).describe(
    spec.label + (spec.unit ? " in " + spec.unit : ""),
  );
});
export const ruleSchema: z.ZodType<Rule> = z.union([
  ...comparisons,
  z.strictObject({
    field: z.literal("walkability"),
    operator: z.literal("higher"),
    importance: z.enum(["low", "medium", "high"]),
  }),
  z
    .strictObject({
      field: z.enum(fieldNames),
      operator: z.literal("unknown"),
      importance: z.literal("required"),
    })
    .describe(
      "Only after a buyer agrees to review homes missing this fact. Never an exact match for the original requirement.",
    ),
]);
const count = z.int().min(0).max(100000000);
const year = z.int().min(1600).max(2200);
const market = z.strictObject({
  city: z.string().trim().min(1).max(80),
  state: z
    .string()
    .trim()
    .regex(/^[a-zA-Z]{2}$/),
});
const limitations = z.array(z.string().trim().min(1).max(100)).max(8).default([]);
const miles = z.number().positive().max(2);
const priority = z.enum(["low", "medium", "high"]).default("medium");
export const criteria = z
  .strictObject({
    cities: z.array(market).min(1).max(8),
    criteria: z
      .array(ruleSchema)
      .max(maxRules)
      .default([])
      .describe(
        "Use one rule per requirement or weighted preference. Multiple rules may use the same field.",
      ),
    dataset: z.enum(["real", "sample", "fixture"]).optional(),
    listingType: z.enum(["sale", "rental"]).default("sale"),
    zipCode: z
      .string()
      .regex(/^\d{5}$/)
      .optional(),
    propertyType: z.enum(homeTypes).optional(),
    minPrice: count.optional(),
    maxPrice: count.optional(),
    minBedrooms: count.optional(),
    minBathrooms: z.number().min(0).max(100).optional(),
    minSquareFootage: count.optional(),
    maxSquareFootage: count.optional(),
    minLotSize: count.optional(),
    minYearBuilt: year.optional(),
    maxYearBuilt: year.optional(),
    maxMonthlyHoa: count.optional(),
    hasPool: z.boolean().optional(),
    hasCooling: z.boolean().optional(),
    minGarageSpaces: z.int().positive().max(50).optional(),
    minWalkabilityIndex: z.number().min(1).max(20).optional(),
    preferWalkability: z.enum(["low", "medium", "high"]).optional(),
    withPropertyRecord: z.literal(true).optional(),
    withStreetPreview: z.literal(true).optional(),
    nearby: z
      .array(
        z.strictObject({
          category: z.enum(destinations),
          maxMiles: miles,
          importance: z.union([z.literal("required"), priority]).default("medium"),
        }),
      )
      .max(5)
      .default([]),
    radius: z
      .strictObject({
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        miles: z.number().positive().max(200),
      })
      .optional(),
    preferences: z
      .array(
        z.strictObject({
          field: z.enum(["bedrooms", "lotSize", "yearBuilt", "squareFootage", "bathrooms"]),
          target: z.number().positive().max(100000000),
          importance: priority,
          proxyFor: z.enum(["office space", "yard space", "less renovation"]).optional(),
        }),
      )
      .max(6)
      .default([]),
    unsupportedRequirements: limitations,
    unsupportedPreferences: limitations,
    sort: z.enum(["relevance", "priceAsc", "priceDesc"]).default("relevance"),
    includeAllByPrice: z
      .boolean()
      .optional()
      .describe(
        "For price sorts, include all homes meeting the requirements even without preference points. Omit unless requested.",
      ),
    limit: z.int().min(1).max(12).default(6),
    offset: z.int().min(0).max(10000).default(0),
  })
  .superRefine((input, ctx) => {
    const rules = expandedRules(input);
    const conflict = requiredConflict(rulesFor(input));
    if (conflict) ctx.addIssue({ code: "custom", message: conflict });
    if (rules.length > maxRules) ctx.addIssue({ code: "custom", message: "Too many criteria" });
    for (const rule of rules.slice(input.criteria.length)) {
      if (!ruleSchema.safeParse(rule).success)
        ctx.addIssue({ code: "custom", message: "Invalid condition for " + rule.field });
    }
  });

export type Criteria = z.infer<typeof criteria>;
