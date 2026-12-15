// Accept only the src from a Google Maps Share → Embed a map snippet.
export function googleEmbed(value: unknown) {
  if (typeof value !== "string" || !/^https:\/\/www\.google\.com\/maps\/embed\?pb=![\w.!%~-]+$/.test(value))
    return null;
  return value;
}
