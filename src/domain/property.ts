export const homeTypes = ["Single Family", "Condo", "Townhouse", "Manufactured", "Multi-Family"] as const;
export type Market = { city: string; state: string };
export type Coordinates = { latitude: number; longitude: number };
export type Home = Market &
  Coordinates & {
    formattedAddress: string;
    addressLine1: string;
    addressLine2: string | null;
    zipCode: string;
    propertyType: (typeof homeTypes)[number];
    bedrooms: number | null;
    bathrooms: number | null;
    squareFootage: number | null;
    lotSize: number | null;
    yearBuilt: number | null;
  };

export type SaleRecord = {
  propertyExternalId: string;
  listingExternalId: string;
  home: Home;
  price: number | null;
  hoaFee: number | null;
  listedAt: Date | null;
  providerLastSeen: Date | null;
  facts?: {
    pool?: boolean;
    poolType?: string;
    cooling?: boolean;
    coolingType?: string;
    garageSpaces?: number;
    garageType?: string;
    garage?: boolean;
    patio?: string;
    heating?: string;
    roof?: string;
    rooms?: number;
  };
  photos?: { externalId: string; url: string; attribution: string; license: string }[];
  saleSubtype?: "standard" | "new_construction" | null;
};
export function marketKey({ city, state }: Market) {
  return [city, state].join("-").toLowerCase();
}
