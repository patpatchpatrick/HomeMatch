// Build an offline, explicit allowlist. Never serve the project directory or an environment file.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const uri = (file, mime) => "data:" + mime + ";base64," + readFileSync(file).toString("base64");
const assets = {
  logo: uri("../widget/assets/HomeMatch-logo.svg", "image/svg+xml"),

  font: uri("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "font/woff2"),
  ...Object.fromEntries(
    ["result", "details", "refined", "comparison"].map((name) => [
      name,
      uri("assets/" + name + ".png", "image/png"),
    ]),
  ),
};
const code = [
  ["src/search/postgres.ts", 'if (rule.importance === "required") {', 11, [2, 3, 9]],
  ["src/ingestion/budget.ts", "WITH reservation AS (", 11, [4, 5, 6]],
  ["tests/integration/database.test.ts", 'test("hard filters exclude', 13, [3, 4, 10, 12]],
].map(([path, needle, size, focus]) => {
  const source = readFileSync("../" + path, "utf8").split("\n");
  const start = source.findIndex((line) => line.includes(needle));
  if (start < 0) throw Error("Review excerpt for " + path);
  const lines = source.slice(start, start + size);
  const pad = Math.min(...lines.filter(Boolean).map((l) => l.search(/\S/)));
  return { path, first: start + 1, focus, lines: lines.map((l) => l.slice(pad)) };
});
mkdirSync(".generated", { recursive: true });
writeFileSync(
  ".generated/assets.ts",
  "export const assets = " +
    JSON.stringify(assets) +
    ";\nexport const excerpts = " +
    JSON.stringify(code, null, 2) +
    ";\n",
);
