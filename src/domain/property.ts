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
  saleSubtype?: "standard" | "new_construction" | null;
};
export function marketKey({ city, state }: Market) {
  return [city, state].join("-").toLowerCase();
}
