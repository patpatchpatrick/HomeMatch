import { z } from "zod";

const label = z.string().trim().max(240).nullish();
const count = z.number().nonnegative().nullish();
export const details = z.object({
  propertyType: label,
  style: label,
  numBedrooms: count,
  numBathrooms: count,
  sqft: label,
  yearBuilt: label,
  numParkingSpaces: count,
  numGarageSpaces: count,
  airConditioning: label,
  heating: label,
  swimmingPool: label,
  patio: label,
  roofMaterial: label,
});
export const image = z.string().regex(/^sample\/IMG-[a-zA-Z0-9_-]+\.jpg$/);
const row = z.object({
  address: z.object({ city: z.literal("Austin"), state: z.literal("TX") }),
  listPrice: count,
  details,
  images: z.array(image).max(200),
  rooms: z.array(z.unknown()).nullish(),
});

// The legacy 20-row gallery uses a separate projection without street details.
// Reject non-sample media and strip all addresses, remarks, contacts and IDs.
export const samples = z
  .array(
    z.object({
      sample: z.int().positive(),
      city: z.literal("Austin"),
      state: z.literal("TX"),
      price: count,
      detail: details,
      images: z.array(image).max(40),
      rooms: count,
    }),
  )
  .min(1)
  .max(20);

export function parseRepliersSample(raw: unknown) {
  const page = z
    .object({ unrecognizedParams: z.array(z.string()).max(0), listings: z.array(row).min(1).max(20) })
    .parse(raw);
  return samples.parse(
    page.listings.map((r, i) => ({
      sample: i + 1,
      city: r.address.city,
      state: r.address.state,
      price: r.listPrice,
      detail: r.details,
      images: r.images.slice(0, 40),
      rooms: r.rooms?.length,
    })),
  );
}
