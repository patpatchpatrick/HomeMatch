import { App } from "@modelcontextprotocol/ext-apps";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { regions } from "../../src/domain/regions.js";
import type { Results } from "../../src/search/service.js";

export type Query = (args: Record<string, unknown>) => Promise<Results>;
type Render = (query: Query, result?: Results) => void;
type Response = { isError?: unknown; structuredContent?: unknown; _meta?: unknown };

// Search facts are model-visible. Match the widget-only images by listing ID.
function unpack(result: Response): Results {
  if (result.isError || !result.structuredContent) throw new Error("Search failed");
  const data = result.structuredContent as Results;
  const meta = result._meta as
    { galleries?: Record<string, string[]>; streetTickets?: Record<string, string> } | undefined;
  return {
    ...data,
    homes: data.homes.map((h) => ({
      ...h,
      photos: meta?.galleries?.[h.listingId] ?? [],
      streetTicket: meta?.streetTickets?.[h.propertyId],
    })),
  };
}

export async function connectHost(app: App, show: Render, onError: () => void) {
  const query: Query = async (args) => {
    const next = unpack(await app.callServerTool({ name: "search_homes", arguments: args }));
    // A widget click doesn't start a new chat turn. Share the latest selection
    // with hosts supporting context updates for follow-ups like "the first one".
    void app
      .updateModelContext({
        structuredContent: {
          criteria: next.criteria,
          status: next.status,
          total: next.total,
          priceFit: next.priceFit,
          fieldCoverage: next.fieldCoverage,
          unresolved: next.unresolved,
          covered: next.covered.map((m) => ({ city: m.city, state: m.state, dataset: m.dataset })),
          uncovered: next.uncovered,
          visibleHomes: next.homes.map(({ propertyId, listingId, sample }) => ({
            propertyId,
            listingId,
            sample,
          })),
        },
      })
      .catch(() => {});
    return next;
  };
  app.ontoolresult = (result) => {
    try {
      show(query, unpack(result));
    } catch {
      onError();
    }
  };
  show(query);
  await app.connect();
}

export async function connectLocal(show: Render, fixtures: boolean) {
  const client = new Client({ name: "homematch-preview", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", location.href)));
  const query: Query = async (args) =>
    unpack(await client.callTool({ name: "search_homes", arguments: args }));
  const austin = location.hash === "#austin" && !fixtures;
  show(
    query,
    fixtures
      ? undefined
      : await query({
          cities: austin
            ? [{ city: "Austin", state: "TX" }]
            : regions.maricopa.cities.map((city) => ({ city, state: regions.maricopa.state })),
          minBedrooms: 3,
          maxPrice: 650000,
        }),
  );
}
