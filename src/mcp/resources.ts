import { readFileSync } from "node:fs";
import type { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { type discoveryBrand, iconUrl } from "./branding.js";
import { streetOrigin } from "./street.js";

export const uri = "ui://homematch/search-v11.html";
export const compareUri = "ui://homematch/compare-v2.html";
const script = readFileSync(new URL("../../dist/widget/search.js", import.meta.url), "utf8");
export function renderWidget(local = false, fixtures = false) {
  const street = fixtures ? "" : (streetOrigin() ?? "");
  return `<!doctype html><html lang="en"><meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <link rel="icon" href="${iconUrl}"><title>HomeMatch · Search homes</title>
    <body><main data-fixtures="${fixtures}" data-local="${local}" data-street="${street}"></main><script>${script.replace(/<\/script/gi, "<\\/script")}</script></body></html>`;
}

export function registerResources(
  server: McpServer,
  fixtures: boolean,
  brand: ReturnType<typeof discoveryBrand>,
) {
  const origin = fixtures ? null : streetOrigin();
  const frameDomains = origin?.startsWith("https://")
    ? ["https://www.google.com", origin]
    : ["https://www.google.com"];
  registerAppResource(server, "HomeMatch results", uri, brand, async () => ({
    contents: [
      {
        uri,
        mimeType: RESOURCE_MIME_TYPE,
        text: renderWidget(false, fixtures),
        _meta: {
          "openai/widgetDescription":
            "HomeMatch displays paginated homes in ranked or sorted order with photos, prices, match reasons and nearby places. View property details expands each card inline. Narrow search edits filters, priorities and sorting inside the widget.",
          ui: { csp: { frameDomains, resourceDomains: ["https://cdn.repliers.io"] } },
        },
      },
    ],
  }));
  registerAppResource(server, "HomeMatch comparison", compareUri, brand, async () => ({
    contents: [
      {
        uri: compareUri,
        mimeType: RESOURCE_MIME_TYPE,
        text: renderWidget(false, fixtures),
        _meta: {
          "openai/widgetDescription":
            "Side-by-side home comparison with fit, price and space differences, preferences, nearby amenities and property facts.",
          ui: { csp: { frameDomains, resourceDomains: ["https://cdn.repliers.io"] } },
        },
      },
    ],
  }));
}
