import type { SearchService } from "../search/service.js";
import { discoveryBrand, iconUrl } from "./branding.js";
import { registerComparison } from "./compare.js";
import { registerResources } from "./resources.js";
import { registerLookups } from "./lookups.js";
import { registerSearch } from "./search.js";
import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";

const uri = "ui://homematch/status-v2.html";
const script = readFileSync(new URL("../../dist/widget/status.js", import.meta.url), "utf8");
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root { color-scheme: light dark }
  body { font: 15px/1.5 system-ui; padding: 12px }
  strong { display: flex; gap: 6px; align-items: center; font-size: 21px }
  output { display: block; margin-top: 4px }
</style>
<strong><img alt="" width="34" height="34" src="${iconUrl}">HomeMatch</strong>
<output>Waiting for the connection check…</output>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script></html>`;

export function createMcpServer(search?: SearchService, fixtures = false, demoHost?: string) {
  const brand = discoveryBrand(demoHost);
  const server = new McpServer({ name: "homematch", title: "HomeMatch", version: "0.1.0", ...brand });
  registerAppResource(server, "HomeMatch status", uri, brand, async () => ({
    contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html }],
  }));

  registerAppTool(
    server,
    "check_connection",
    {
      title: "Check HomeMatch connection",
      ...brand,
      description: "Verify the HomeMatch connection. This diagnostic does not search for homes.",
      annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
      inputSchema: z.strictObject({}),
      outputSchema: z.object({ connected: z.boolean() }),
      _meta: { ui: { resourceUri: uri } },
    },
    async () => ({
      content: [{ type: "text", text: "HomeMatch is connected." }],
      structuredContent: { connected: true },
    }),
  );
  if (search) {
    const context = { server, service: search, fixtures, brand };
    registerResources(server, fixtures, brand);
    registerSearch(context);
    registerLookups(context);
    registerComparison(context);
  }
  return server;
}
