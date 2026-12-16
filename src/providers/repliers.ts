import { austinSample } from "../domain/regions.js";
import { z } from "zod";
import { setTimeout as wait } from "node:timers/promises";
import { details, image } from "./repliers-sample.js";
import { FeedError, type PageRequest, type SaleProvider, type Page } from "./contracts.js";
import type { Home, SaleRecord } from "../domain/property.js";

const label = z.string().trim().max(140).nullish();
const listing = z.object({
  boardId: z.int().nonnegative(),
  mlsNumber: z.string().regex(/^[a-zA-Z0-9_-]+$/),
  type: z.string(),
  status: z.string(),
  class: z.string(),
  listPrice: z.number().nonnegative().nullish(),
  address: z.object({
    city: z.string(),
    state: z.string(),
    zip: z.string().regex(/^\d{5}(?:-\d{4})?$/),
    streetNumber: label,
    streetDirectionPrefix: label,
    streetName: z.string().trim().min(1).max(150),
    streetSuffix: label,
    streetDirection: label,
    unitNumber: label,
  }),
  map: z.object({ latitude: z.number().min(29).max(31), longitude: z.number().min(-99).max(-96) }),
  details,
  lot: z.object({ squareFeet: z.number().nonnegative().nullish() }).nullish(),
  rooms: z.array(z.unknown()).nullish(),
  images: z.array(z.string()).max(250).nullish(),
});
const pageSchema = z.object({
  unrecognizedParams: z.array(z.string()).max(0),
  count: z.int().nonnegative(),
  page: z.int().positive(),
  listings: z.array(z.unknown()).max(100),
});
const styles = new Map<string, Home["propertyType"]>([
  ["Single Family Residence", "Single Family"],
  ["Mobile Home", "Manufactured"],
  ["Duplex", "Multi-Family"],
  ["Triplex", "Multi-Family"],
  ["Quadruplex", "Multi-Family"],
]);
const exactInteger = (s?: string | null) => (s && /^[1-9]\d{0,7}$/.test(s) ? Number(s) : null);
function reported(value: string | null | undefined) {
  if (!value || /^(unknown|see remarks|other|n\/a)$/i.test(value)) return undefined;
  return !/^none$/i.test(value);
}
export function normalizeAustin(raw: unknown, request: PageRequest): Page<SaleRecord> {
  const parsed = pageSchema.safeParse(raw);
  if (!parsed.success || (parsed.data.page - 1) * request.limit !== request.offset)
    throw new FeedError("Unexpected Repliers page");
  const { listings, count } = parsed.data;
  const records: SaleRecord[] = [];
  const skipped = { invalid: 0, duplicate: 0, outsideMarket: 0, inactive: 0, unsupportedType: 0 };
  const seen = new Set<string>();
  for (const entry of listings) {
    const parsed = listing.safeParse(entry);
    if (!parsed.success) {
      skipped.invalid++;
      continue;
    }
    const r = parsed.data,
      a = r.address,
      d = r.details;
    if (a.city !== austinSample.city || a.state !== austinSample.state) {
      skipped.outsideMarket++;
      continue;
    }
    if (r.status !== "A" || r.type !== "Sale" || r.class !== "ResidentialProperty") {
      skipped.inactive++;
      continue;
    }
    const propertyType = styles.get(d.style ?? "");
    if (!propertyType) {
      skipped.unsupportedType++;
      continue;
    }
    if (
      !a.streetNumber ||
      [d.numBedrooms, d.numGarageSpaces].some((n) => n != null && !Number.isInteger(n))
    ) {
      skipped.invalid++;
      continue;
    }
    const id = r.boardId + "-" + r.mlsNumber;
    if (seen.has(id)) {
      skipped.duplicate++;
      continue;
    }
    seen.add(id);
    const line = [a.streetNumber, a.streetDirectionPrefix, a.streetName, a.streetSuffix, a.streetDirection]
      .filter(Boolean)
      .join(" ");
    const zipCode = a.zip.slice(0, 5);
    const garage = d.numGarageSpaces;
    const photos = [...new Set(r.images ?? [])].filter((s) => image.safeParse(s).success).slice(0, 40);
    records.push({
      propertyExternalId: id,
      listingExternalId: id,
      price: r.listPrice ?? null,
      hoaFee: null,
      listedAt: null,
      providerLastSeen: null,
      home: {
        formattedAddress:
          line +
          (a.unitNumber ? " #" + a.unitNumber : "") +
          `, ${austinSample.city}, ${austinSample.state} ` +
          zipCode,
        addressLine1: line,
        addressLine2: a.unitNumber ?? null,
        city: austinSample.city,
        state: austinSample.state,
        zipCode,
        ...r.map,
        propertyType,
        bedrooms: d.numBedrooms ?? null,
        bathrooms: d.numBathrooms ?? null,
        squareFootage: exactInteger(d.sqft),
        lotSize: r.lot?.squareFeet ? Math.floor(r.lot.squareFeet) : null,
        yearBuilt: exactInteger(d.yearBuilt),
      },
      facts: {
        pool: reported(d.swimmingPool),
        poolType: d.swimmingPool || undefined,
        cooling: reported(d.airConditioning),
        coolingType: d.airConditioning || undefined,
        garageSpaces: garage ?? undefined,
        garageType: garage ? "Garage" : undefined,
        garage: garage == null ? undefined : garage > 0,
        heating: d.heating || undefined,
        patio: d.patio || undefined,
        roof: d.roofMaterial || undefined,
        rooms: r.rooms?.length || undefined,
      },
      photos: photos.map((path, i) => ({
        externalId: String(i).padStart(3, "0") + "-" + path,
        url: "https://cdn.repliers.io/" + path + "?class=medium",
        attribution: "Repliers · Sample data",
        license: "Repliers prototype sample",
      })),
    });
  }
  const next = request.offset + listings.length;
  if (next < count && listings.length !== request.limit) throw new FeedError("Incomplete Repliers page");
  return { received: listings.length, records, skipped, nextOffset: next < count ? next : null };
}
export class RepliersAustin implements SaleProvider {
  readonly id = "repliers-sample";
  readonly capabilities = { activeSales: true, sample: true, pageSize: 100 } as const;
  constructor(private readonly key: string) {}
  async fetchPage(request: PageRequest) {
    const { market, offset, limit } = request;
    if (
      !this.key ||
      market.city !== austinSample.city ||
      market.state !== austinSample.state ||
      offset % limit
    )
      throw new FeedError("Expected test credentials and an Austin sample page");
    if (offset) await wait(1100);
    const url = new URL("https://api.repliers.io/listings");
    url.search = new URLSearchParams({
      status: "A",
      type: "sale",
      class: "residential",
      city: austinSample.city,
      state: austinSample.state,
      resultsPerPage: String(limit),
      pageNum: String(offset / limit + 1),
      fields: "mlsNumber,boardId,status,type,class,address,map,listPrice,details,lot.squareFeet,images,rooms",
    }).toString();
    const response = await fetch(url, {
      headers: { "REPLIERS-API-KEY": this.key, Accept: "application/json" },
      signal: AbortSignal.timeout(25000),
      redirect: "error",
    });
    if (!response.ok) throw new FeedError("Repliers HTTP " + response.status);
    const raw = await response.json();
    const page = normalizeAustin(raw, request);
    // A production credential must never silently turn real listings into samples.
    if (page.received && !page.records.length)
      throw new FeedError("No usable Austin records. Check field mapping.");
    if (page.received && !page.records.some((r) => r.photos?.length))
      throw new FeedError("No sample media on this page. Check test credentials.");
    return page;
  }
}
