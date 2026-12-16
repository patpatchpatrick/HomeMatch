export const regions = {
  maricopa: {
    state: "AZ",
    cities: ["Phoenix", "Scottsdale", "Tempe"],
    bounds: [-113, 32, -110, 35],
    counties: ["04013"],
  },
  austin: {
    state: "TX",
    cities: ["Austin"],
    bounds: [-99, 29, -96, 31],
    counties: ["48453", "48491", "48209"],
  },
};
export type Region = keyof typeof regions;

// The Repliers agreement and adapter currently cover one simulated market.
export const austinSample = { city: regions.austin.cities[0]!, state: regions.austin.state };
