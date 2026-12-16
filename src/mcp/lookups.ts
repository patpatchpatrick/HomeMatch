import { annotations, text, safely, type ToolContext } from "./tool-response.js";
import { describeMarket } from "../search/service.js";
import { z } from "zod";

export function registerLookups({ server, service, brand }: ToolContext) {
  server.registerTool(
    "get_coverage",
    {
      title: "Check HomeMatch coverage",
      description: "Read indexed cities, partial coverage, counts, capabilities and import times.",
      ...brand,
      annotations,
      inputSchema: z.strictObject({}),
    },
    async () =>
      safely(async () => {
        const result = await service.coverage();
        return {
          structuredContent: result,
          content: text(
            result.markets.map((m) => `${describeMarket(m)} · ${m.count} indexed homes`).join("; ") ||
              "No cities indexed yet.",
          ),
        };
      }),
  );
  server.registerTool(
    "get_home_details",
    {
      title: "Read home details",
      description:
        "Label fixture=true as synthetic and sample=true as simulated. Retrieve indexed facts from property and optional listing IDs. Use area.summary and area.limitations for local context. EPA ranks Census block groups on a 1–20 scale. Never infer neighborhood demographics or safety. Nearby places are data from © OpenStreetMap contributors (https://www.openstreetmap.org/copyright). Distances are straight-line. Access and routes are unverified.",
      ...brand,
      annotations,
      inputSchema: z.strictObject({ propertyId: z.uuid(), listingId: z.uuid().optional() }),
    },
    async ({ propertyId, listingId }) =>
      safely(async () => {
        const home = await service.details(propertyId, listingId);
        if (!home) return { isError: true, content: text("No indexed sale for these IDs.") };
        const { photos, ...facts } = home;
        return {
          structuredContent: { home: { ...facts, photoCount: photos.length } },
          _meta: { galleries: { [home.listingId]: photos } },
          content: text(
            (home.fixture
              ? `Synthetic fixture only. ${home.address}.`
              : home.sample
                ? `Simulated Repliers example only. ${home.address}.`
                : `${home.address}. Availability may have changed since import.`) +
              (Object.keys(home.nearby).length
                ? " Nearby distances are straight-line. © OpenStreetMap contributors (https://www.openstreetmap.org/copyright)."
                : ""),
          ),
        };
      }),
  );
}
