import { readFileSync } from "node:fs";

// Keep widget HTML and local discovery independent of a public host.
export const mark = readFileSync(new URL("../../dist/widget/HomeMatch-icon.png", import.meta.url));
export const iconUrl = "data:image/png;base64," + mark.toString("base64");
export const iconPath = "/icon.png";

export function discoveryBrand(demoHost?: string) {
  const src = demoHost ? `https://${demoHost}${iconPath}` : iconUrl;
  return { icons: [{ src, mimeType: "image/png", sizes: ["64x64"] }] };
}
