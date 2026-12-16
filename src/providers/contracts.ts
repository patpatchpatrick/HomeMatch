import type { Coordinates, Market, SaleRecord } from "../domain/property.js";

export type PageRequest = { market: Market; offset: number; limit: number };
export type SkipCounts = {
  invalid: number;
  unsupportedType: number;
  inactive: number;
  outsideMarket: number;
  duplicate: number;
};
export type Page<T> = { records: T[]; received: number; nextOffset: number | null; skipped?: SkipCounts };
export interface SaleProvider {
  readonly id: string;
  readonly capabilities: { sample?: true; fixture?: true; activeSales: true; pageSize: number };
  fetchPage(request: PageRequest): Promise<Page<SaleRecord>>;
}

// Enrichments run independently of the property feed and read-only search.
export interface ImageryProvider {
  readonly id: string;
  findImages(
    home: Coordinates & { propertyId: string },
    limit: number,
  ): Promise<
    {
      externalId: string;
      url: string;
      kind: "street" | "aerial" | "listing";
      attribution: string;
      license: string;
      capturedAt: Date | null;
      associationConfidence: number | null;
    }[]
  >;
}
export interface AmenityProvider {
  readonly id: string;
  fetchPage(request: PageRequest & { category: string }): Promise<
    Page<
      Coordinates & {
        externalId: string;
        name: string | null;
        category: string;
      }
    >
  >;
}

export class FeedError extends Error {
  constructor(
    message: string,
    readonly transient = false,
  ) {
    super(message);
  }
}
