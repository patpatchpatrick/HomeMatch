import type { Market, SaleRecord } from "../domain/property.js";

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

export class FeedError extends Error {
  constructor(
    message: string,
    readonly transient = false,
  ) {
    super(message);
  }
}
