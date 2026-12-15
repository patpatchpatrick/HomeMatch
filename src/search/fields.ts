import { homeTypes } from "../domain/property.js";

// Public vocabulary shared by the form and the server. SQL stays on the server.
export const weights = { low: 1, medium: 2, high: 3 } as const;
export const destinations = ["park", "grocery", "restaurant", "cafe", "trailhead"] as const;
export type Destination = (typeof destinations)[number];
export const importanceLevels = ["required", "high", "medium", "low"] as const;
export const maxRules = 24;
export type Importance = (typeof importanceLevels)[number];
export type Operator = "eq" | "gte" | "lte" | "higher" | "unknown";
export const operators: Record<Operator, string> = {
  eq: "Equals",
  gte: "At least",
  lte: "At most",
  higher: "Prefer higher",
  unknown: "Unknown only",
};
export type Value = number | boolean | string;
export type Definition = {
  label: string;
  kind: "number" | "boolean" | "choice" | "distance";
  operators: readonly Operator[];
  initial: Value;
  min?: number;
  max?: number;
  integer?: boolean;
  choices?: readonly string[];
  unit?: string;
  proxy?: string;
};
function numeric(label: string, initial: number, options: Partial<Definition> = {}): Definition {
  return {
    label,
    initial,
    kind: "number",
    operators: ["gte", "lte", "eq"],
    min: 0,
    max: 100000000,
    integer: true,
    ...options,
  };
}
const flag = (label: string): Definition => ({ label, initial: true, operators: ["eq"], kind: "boolean" });
const distance = (label: string, initial = 1): Definition => ({
  label,
  initial,
  kind: "distance",
  operators: ["lte"],
  min: 0.001,
  max: 2,
  unit: "mi",
});
export const fields = {
  price: numeric("Price", 650000, { operators: ["lte", "gte", "eq"], unit: "USD" }),
  bedrooms: numeric("Bedrooms", 3, { proxy: "office space" }),
  bathrooms: numeric("Bathrooms", 2, { integer: false, max: 100 }),
  propertyType: {
    kind: "choice",
    label: "Property type",
    initial: homeTypes[0],
    choices: homeTypes,
    operators: ["eq"],
  },
  squareFootage: numeric("Living area", 2000, { unit: "sq ft" }),
  lotSize: numeric("Lot size", 8000, { unit: "sq ft", proxy: "yard space" }),
  yearBuilt: numeric("Year built", 2015, { min: 1600, max: 2200, proxy: "less renovation" }),
  monthlyHoa: numeric("Monthly HOA", 150, { operators: ["lte", "gte", "eq"], unit: "USD" }),
  pool: flag("Pool"),
  cooling: flag("Cooling"),
  garageSpaces: numeric("Garage spaces", 2, { max: 50 }),
  patio: flag("Patio"),
  photos: flag("Listing photos"),
  walkability: numeric("EPA walkability", 12, {
    min: 1,
    max: 20,
    integer: false,
    operators: ["gte", "lte", "eq", "higher"],
  }),
  park: distance("Park", 0.5),
  grocery: distance("Grocery store"),
  cafe: distance("Café"),
  restaurant: distance("Restaurant"),
  trailhead: distance("Trailhead"),
} satisfies Record<string, Definition>;
export type Field = keyof typeof fields;
export const fieldNames = Object.keys(fields) as Field[];
export const definition = (field: Field): Definition => fields[field];
export type Rule = {
  field: Field;
  operator: Operator;
  importance: Importance;
  value?: Value;
  proxyFor?: string;
};
export function formatValue(field: Field, value: Value) {
  const spec = definition(field);
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (typeof value === "string" || field === "yearBuilt") return String(value);
  const display = value.toLocaleString("en-US", { maximumFractionDigits: 3 });
  return spec.unit === "USD" ? "$" + display : display + (spec.unit ? " " + spec.unit : "");
}
export function describeRule(rule: Rule) {
  const name = fields[rule.field].label;
  if (rule.operator === "unknown") return name + " unknown";
  if (rule.operator === "higher") return "Higher " + name;
  const symbol = { gte: "≥", lte: "≤", eq: "=" }[rule.operator];
  const proxy = rule.proxyFor ? " (proxy for " + rule.proxyFor + ", unverified)" : "";
  return name + " " + symbol + " " + formatValue(rule.field, rule.value!) + proxy;
}
