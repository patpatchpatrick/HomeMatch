import { randomUUID } from "node:crypto";
import type { McpServer } from "@modelcontextprotocol/server";
import type { discoveryBrand } from "./branding.js";
import type { SearchService } from "../search/service.js";

export type ToolContext = {
  server: McpServer;
  service: SearchService;
  fixtures: boolean;
  brand: ReturnType<typeof discoveryBrand>;
};
export const annotations = { readOnlyHint: true, destructiveHint: false, openWorldHint: false };
export const text = (value: string) => [{ type: "text" as const, text: value }];
export async function safely<T>(action: () => Promise<T>) {
  try {
    return await action();
  } catch {
    const reference = randomUUID();
    console.error({ category: "index_read_failed", reference });
    return {
      isError: true,
      content: text(`HomeMatch could not read the local index. Please retry. Reference ${reference}.`),
    };
  }
}
