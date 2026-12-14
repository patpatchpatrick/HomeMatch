import { FeedError } from "./contracts.js";
import { z } from "zod";
import { homeTypes, marketKey, type SaleRecord } from "../domain/property.js";
import type { PageRequest, SaleProvider } from "./contracts.js";

const nonempty = z.string().trim().min(1);
const number = z.number().nonnegative().nullish();
const integer = z.int().nonnegative().max(2147483647).nullish();
const instant = z.iso.datetime({ offset: true }).nullish();
const sale = z.object({
  id: nonempty,
  formattedAddress: nonempty,
  addressLine1: nonempty,
  addressLine2: z.string().nullish(),
  city: nonempty,
  state: nonempty,
  zipCode: z.string().regex(/^\d{5}$/),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  propertyType: z.enum(homeTypes),
  bedrooms: integer,
  bathrooms: number,
  squareFootage: integer,
  lotSize: integer,
  yearBuilt: integer,
  status: z.literal("Active"),
  price: number,
  hoa: z.object({ fee: number }).nullish(),
  listedDate: instant,
  lastSeenDate: instant,
});

export function normalizePage(raw: unknown, request: PageRequest) {
  if (!Array.isArray(raw) || raw.length > request.limit) throw new FeedError("Invalid page");
  const records = new Map<string, SaleRecord>();
  for (const item of raw) {
    const parsed = sale.safeParse(item);
    if (!parsed.success || marketKey(parsed.data) !== marketKey(request.market)) continue;
    const row = parsed.data;
    records.set(row.id, {
      propertyExternalId: row.id,
      listingExternalId: row.id,
      home: {
        ...request.market,
        formattedAddress: row.formattedAddress,
        addressLine1: row.addressLine1,
        addressLine2: row.addressLine2 ?? null,
        zipCode: row.zipCode,
        latitude: row.latitude,
        longitude: row.longitude,
        propertyType: row.propertyType,
        bedrooms: row.bedrooms ?? null,
        bathrooms: row.bathrooms ?? null,
        squareFootage: row.squareFootage ?? null,
        lotSize: row.lotSize ?? null,
        yearBuilt: row.yearBuilt ?? null,
      },
      price: row.price ?? null,
      hoaFee: row.hoa?.fee ?? null,
      listedAt: row.listedDate ? new Date(row.listedDate) : null,
      providerLastSeen: row.lastSeenDate ? new Date(row.lastSeenDate) : null,
    });
  }
  if (raw.length && !records.size) throw new FeedError("No valid residential records in page");
  return {
    records: [...records.values()],
    received: raw.length,
    nextOffset: raw.length === request.limit ? request.offset + raw.length : null,
  };
}

export function saleUrl({ market, offset, limit }: PageRequest) {
  const url = new URL("https://api.rentcast.io/v1/listings/sale");
  url.search = new URLSearchParams({
    ...market,
    status: "Active",
    limit: String(limit),
    offset: String(offset),
  }).toString();
  return url;
}

export class RentCast implements SaleProvider {
  readonly id = "rentcast";
  readonly capabilities = { activeSales: true, pageSize: 500 } as const;
  constructor(private readonly key: string) {}
  async fetchPage(request: PageRequest) {
    const response = await fetch(saleUrl(request), {
      headers: { "X-Api-Key": this.key, Accept: "application/json" },
      signal: AbortSignal.timeout(25000),
      redirect: "error",
    }).catch(() => {
      throw new FeedError("Provider connection failed", true);
    });
    if (!response.ok) throw new FeedError(`Provider HTTP ${response.status}`, response.status >= 500);
    const body: unknown = await response.json().catch(() => {
      throw new FeedError("Invalid provider JSON");
    });
    return normalizePage(body, request);
  }
}
