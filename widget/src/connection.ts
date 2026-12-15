import { App } from "@modelcontextprotocol/ext-apps";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { regions } from "../../src/domain/regions.js";
import type { Results } from "../../src/search/service.js";
import type { Comparison } from "../../src/search/comparison.js";

export type View = Results | Comparison;
export type Choice = { propertyId: string; homeNumber: number };
export type Tools = {
  query: (args: Record<string, unknown>) => Promise<Results>;
  compare: (propertyIds: string[], criteria: Results["criteria"]) => Promise<Comparison>;
  context: (view: View, selected?: Choice[]) => void;
};
type Render = (tools: Tools, result?: View) => void;
type Response = { isError?: unknown; structuredContent?: unknown; _meta?: unknown };
type Call = (name: string, args: Record<string, unknown>) => Promise<Response>;

export function isComparison(view?: View): view is Comparison {
  return !!view && "kind" in view && view.kind === "comparison";
}

// Restore widget-only media without adding it to follow-up context.
function unpack(result: Response): View {
  if (result.isError || !result.structuredContent) throw new Error("Tool failed");
  const data = result.structuredContent as View;
  const meta = result._meta as
    { galleries?: Record<string, string[]>; streetTickets?: Record<string, string> } | undefined;
  for (const h of data.homes) {
    h.photos = meta?.galleries?.[h.listingId] ?? [];
    const ticket = meta?.streetTickets?.[h.propertyId];
    if (ticket) Object.assign(h, { streetTicket: ticket });
  }
  return data;
}

function toolsFor(call: Call, app?: App): Tools {
  function context(next: View, selected: Choice[] = []) {
    if (!app) return;
    const comparing = isComparison(next);
    const extra = comparing
      ? {
          kind: next.kind,
          takeaway: next.takeaway,
          homes: next.homes.map(({ photos, streetPreview, ...facts }) => facts),
        }
      : {
          total: next.total,
          priceFit: next.priceFit,
          fieldCoverage: next.fieldCoverage,
          unresolved: next.unresolved,
          comparisonSuggestion: next.comparisonSuggestion,
          covered: next.covered.map(({ city, state, dataset }) => ({ city, state, dataset })),
          uncovered: next.uncovered,
        };
    void app
      .updateModelContext({
        structuredContent: {
          ...extra,
          criteria: next.criteria,
          status: next.status,
          selectedPropertyIds: (comparing ? next.homes : selected).map((h) => h.propertyId),
          visibleHomes: next.homes.map(({ homeNumber, propertyId, listingId, address, sample }) => ({
            homeNumber,
            propertyId,
            listingId,
            address,
            sample,
          })),
        },
      })
      .catch(() => {});
  }
  return {
    context,
    async query(args) {
      const next = unpack(await call("search_homes", args));
      if (isComparison(next)) throw new Error("Expected search results");
      return next;
    },
    async compare(propertyIds, criteria) {
      const next = unpack(await call("compare_homes", { propertyIds, criteria }));
      if (!isComparison(next)) throw new Error("Expected a comparison");
      return next;
    },
  };
}

export async function connectHost(app: App, show: Render, onError: () => void) {
  const tools = toolsFor((name, args) => app.callServerTool({ name, arguments: args }), app);
  app.ontoolresult = (result) => {
    try {
      show(tools, unpack(result));
    } catch {
      onError();
    }
  };
  show(tools);
  await app.connect();
}

export async function connectLocal(show: Render, fixtures: boolean) {
  const client = new Client({ name: "homematch-preview", version: "0.1.0" });
  await client.connect(new StreamableHTTPClientTransport(new URL("/mcp", location.href)));
  const tools = toolsFor((name, args) => client.callTool({ name, arguments: args }));
  const austin = location.hash === "#austin" && !fixtures;
  show(
    tools,
    fixtures
      ? undefined
      : await tools.query({
          cities: austin
            ? [{ city: "Austin", state: "TX" }]
            : regions.maricopa.cities.map((city) => ({ city, state: regions.maricopa.state })),
          minBedrooms: 3,
          maxPrice: 650000,
        }),
  );
}
