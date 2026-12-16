import { expect, test, vi } from "vitest";
import { toolsFor, unpack } from "../widget/src/connection.js";
import { safely } from "../src/mcp/tool-response.js";

const city = { city: "Tempe", state: "AZ" };
const structuredContent = {
  status: "empty",
  total: 0,
  message: "Empty",
  disclosure: "",
  homes: [],
  criteria: { cities: [city], sort: "relevance", offset: 0, limit: 6 },
  appliedCriteria: [],
  covered: [],
  uncovered: [],
  suggestions: [],
  fieldCoverage: [],
  alternatives: [],
};
test("reject failed calls, unknown fields, malformed cards and unexpected media hosts", () => {
  for (const result of [
    { isError: true, structuredContent },
    {
      structuredContent: {
        ...structuredContent,
        appliedCriteria: [{ field: "invalid", operator: "gte", importance: "low" }],
      },
    },
    { structuredContent: { ...structuredContent, homes: [{}] } },
    { structuredContent, _meta: { galleries: { test: ["https://untrusted.example/image"] } } },
  ])
    expect(() => unpack(result)).toThrow();
});
test("model updates are acknowledged in order and a failed update can recover", async () => {
  const updateModelContext = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({});
  const tools = toolsFor(vi.fn(), { updateModelContext });
  const view = unpack({ structuredContent });
  const first = tools.context(view);
  const second = tools.context(view, [{ propertyId: "chosen", homeNumber: 2 }]);
  await expect(first).rejects.toThrow("offline");
  await second;
  expect(updateModelContext.mock.calls[1]![0].structuredContent.selectedPropertyIds).toEqual(["chosen"]);
});
test("diagnostics carry only a bounded category and reference", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const failure = await safely(async () => {
      throw new Error("sensitive detail");
    });
    expect(failure.isError).toBe(true);
    const reference = log.mock.calls[0]![0].reference;
    expect(log).toHaveBeenCalledWith({
      category: "index_read_failed",
      reference: expect.stringMatching(/^[a-f0-9-]{36}$/),
    });
    expect(JSON.stringify(failure)).toContain(reference);
    expect(JSON.stringify([failure, log.mock.calls])).not.toContain("sensitive detail");
  } finally {
    log.mockRestore();
  }
});
