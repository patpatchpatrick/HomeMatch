import type { Field } from "./fields.js";

export const parking = "p.features#>>'{record,garageType}'";
export const street = `(SELECT image_url FROM property_images i WHERE i.property_id=p.id
    AND i.provider='google-share' AND i.image_type='street' AND i.is_primary ORDER BY i.id LIMIT 1)`;
export const record = "p.features->'record'";
export const walkability = "(p.features#>>'{walkability,score}')::float8";
// Only these server-owned expressions and predicates can become SQL.
const patio = "p.features#>>'{record,patio}'";
export const expressions: Record<Field, string> = {
  price: "l.price::float8",
  bedrooms: "p.bedrooms",
  bathrooms: "p.bathrooms::float8",
  propertyType: "p.property_type",
  squareFootage: "p.square_footage",
  lotSize: "p.lot_size",
  yearBuilt: "p.year_built",
  monthlyHoa: "l.hoa_fee::float8",
  pool: "(p.features#>>'{record,pool}')::boolean",
  cooling: "(p.features#>>'{record,cooling}')::boolean",
  garageSpaces: `CASE WHEN ${parking}='Garage' AND p.features#>>'{record,garage}'='true'
 THEN (p.features#>>'{record,garageSpaces}')::int WHEN p.features#>>'{record,garage}'='false' THEN 0 END`,
  patio: `CASE WHEN 'Patio'=ANY(string_to_array(${patio},', ')) THEN true WHEN ${patio}='None' THEN false END`,
  photos: "EXISTS (SELECT 1 FROM property_images i WHERE i.listing_id=l.id AND i.image_type='listing')",
  walkability,
  park: "(p.features#>>'{nearby,park,miles}')::float8",
  grocery: "(p.features#>>'{nearby,grocery,miles}')::float8",
  cafe: "(p.features#>>'{nearby,cafe,miles}')::float8",
  restaurant: "(p.features#>>'{nearby,restaurant,miles}')::float8",
  trailhead: "(p.features#>>'{nearby,trailhead,miles}')::float8",
};
