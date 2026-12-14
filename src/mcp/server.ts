import { readFileSync } from "node:fs";
import { McpServer } from "@modelcontextprotocol/server";
import { registerAppResource, registerAppTool, RESOURCE_MIME_TYPE } from "@modelcontextprotocol/ext-apps/server";
import { z } from "zod";

const uri = "ui://homematch/status-v1.html";
const script = readFileSync(new URL("../../dist/widget.js", import.meta.url), "utf8");
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  :root { color-scheme: light dark }
  body { font: 15px/1.5 system-ui; padding: 12px }
  output { display: block; margin-top: 4px }
</style>
<strong>HomeMatch</strong>
<output>Waiting for the connection check…</output>
<script>${script.replace(/<\/script/gi, "<\\/script")}</script></html>`;

export function createMcpServer() {
  const server = new McpServer({ name: "homematch", version: "0.1.0" });
  registerAppResource(server, "HomeMatch status", uri, {}, async () => ({
    contents: [{ uri, mimeType: RESOURCE_MIME_TYPE, text: html }],
  }));

  registerAppTool(server, "check_connection", {
    title: "Check HomeMatch connection",
    description: "Verify the HomeMatch connection. This diagnostic does not search for homes.",
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
    inputSchema: z.strictObject({}),
    outputSchema: z.object({ connected: z.boolean() }),
    _meta: { ui: { resourceUri: uri } },
  }, async () => ({
    content: [{ type: "text", text: "HomeMatch is connected. Home search is not available yet." }],
    structuredContent: { connected: true },
  }));
  return server;
}
