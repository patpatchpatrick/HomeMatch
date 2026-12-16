// Bundle an explicit local allowlist. Never serve the working directory.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const uri = (file, mime) => "data:" + mime + ";base64," + readFileSync(file).toString("base64");
const assets = {
  tempeResponse: readFileSync("assets/tempe-response.json", "utf8").trimEnd(),
  logo: uri("../widget/assets/HomeMatch-logo.svg", "image/svg+xml"),
  font: uri("node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2", "font/woff2"),
  comparison: uri("assets/comparison.png", "image/png"),
  result: uri("assets/result.png", "image/png"),
};
function excerpt(path, ...ranges) {
  const source = readFileSync("../" + path, "utf8").split("\n");
  const lines = ranges.flatMap(([needle, size = 1]) => {
    const first = source.findIndex((line) => line.includes(needle));
    if (first < 0 || first + size > source.length) throw Error("Review excerpt for " + path);
    return source.slice(first, first + size).map((text, i) => ({ number: first + i + 1, text }));
  });
  const pad = Math.min(...lines.filter((l) => l.text.trim()).map((l) => l.text.search(/\S/)));
  return { path, lines: lines.map((l) => ({ ...l, text: l.text.slice(pad) })) };
}
const excerpts = {
  rentcast: excerpt("src/providers/rentcast.ts", ["bedrooms: row.bedrooms", 3]),
  repliers: excerpt("src/providers/repliers.ts", ["bedrooms: d.numBedrooms", 3]),
  fields: excerpt(
    "src/search/fields.ts",
    ["export const fields =", 4],
    ["pool: flag("],
    ["park: distance("],
    ["grocery: distance("],
  ),
  registry: excerpt(
    "src/search/fields.ts",
    ["bedrooms: numeric("],
    ["bathrooms: numeric("],
    ["pool: flag(", 5],
    ["park: distance(", 2],
  ),
  page: excerpt("studio/src/tempe-page.sql", ["WITH eligible AS", 16]),
  aliases: excerpt("src/search/normalize.ts", ['minPrice: ["price"', 15]),
  normalize: excerpt("src/search/normalize.ts", ["for (const place of input.nearby)", 7]),
  bedroom: excerpt("tests/criteria.test.ts", ["const input = criteria.parse({", 9]),
  boundary: excerpt("tests/integration/database.test.ts", ["const atLimit = await service.search", 5]),
};
mkdirSync(".generated", { recursive: true });
writeFileSync(
  ".generated/assets.ts",
  "export const assets = " +
    JSON.stringify(assets) +
    ";\nexport const excerpts = " +
    JSON.stringify(excerpts, null, 2) +
    ";\n",
);
