export const FPS = 30;
export const WIDTH = 1920,
  HEIGHT = 1080;
// Each row sets the manual animation length in frames and its total screen time
// in the silent export. Speaking time never controls the interactive player.
type Beat = [label: string, frames: number, seconds: number, note: string];
type Chapter = { title: string; beats: Beat[] };
const chapters: Chapter[] = [
  {
    title: "Introduction",
    beats: [
      [
        "HomeMatch",
        28,
        6,
        "Start with the buyer. Two homes can meet the same budget and still suit very different lives. Replay this opening if you want to record the logo entrance.",
      ],
      [
        "The idea",
        22,
        6,
        "Show the live search in ChatGPT now. While OBS is still on ChatGPT, advance once to the architecture overview. Then switch OBS back to Slides.",
      ],
    ],
  },
  {
    title: "System architecture",
    beats: [
      [
        "One codebase, two paths",
        23,
        9,
        "I kept this in one TypeScript project. Offline commands prepare the data. The read-only server answers questions. Both use the same property model and database.",
      ],
      [
        "Data sources",
        20,
        5,
        "Arizona uses RentCast snapshots. Austin is a separate simulated Repliers market. The location sources add context.",
      ],
      [
        "Prepare the index",
        22,
        6,
        "Each adapter translates its feed. The import command handles paging, retries and spending limits. Separate jobs add nearby places and area scores.",
      ],
      [
        "Store the records",
        29,
        7,
        "The database separates a physical property from a priced listing. PostGIS supports radius searches.",
      ],
      [
        "Search and rank",
        24,
        7,
        "The service resolves coverage. PostgreSQL checks mandatory rules, computes fit and orders eligible rows before paging.",
      ],
      [
        "Connect ChatGPT",
        22,
        6,
        "ChatGPT interprets the conversation and hosts our React widget. Both use the same tools for search, details and comparisons. The other two check coverage and connectivity.",
      ],
      [
        "Follow one request",
        54,
        11,
        "Trace the request into PostgreSQL and the ranked page back to ChatGPT. Search reads the prepared index, so a follow-up needs no listing API call.",
      ],
      [
        "Why PostgreSQL?",
        23,
        10,
        "Price, bedrooms and location are structured filters. PostgreSQL handles sorting and PostGIS handles distances. One database avoids syncing a second search index. I’d reconsider if measured latency or text search needs justify it.",
      ],
    ],
  },
  {
    title: "Data enrichment",
    beats: [
      [
        "Source record",
        20,
        5,
        "Follow one real indexed Tempe example on Juniper Street. This is a partial RentCast snapshot.",
      ],
      [
        "Normalize",
        23,
        6,
        "Map the provider record to property and listing fields. Unknown values stay unknown.",
      ],
      [
        "Save by source ID",
        25,
        6,
        "Upsert by provider and external ID so refreshing a page preserves identity. A partial page cannot establish that another home is inactive.",
      ],
      [
        "Add location evidence",
        28,
        8,
        "A later pass stores nearby OpenStreetMap features and EPA block group scores. Meyer Park is roughly 0.14 miles away in a straight line.",
      ],
      [
        "A new provider",
        22,
        5,
        "An authorized feed could implement SaleProvider. Each provider needs field mapping, coverage checks and display rights.",
      ],
      [
        "One field from two feeds",
        24,
        8,
        "The two providers spell bedroom count differently. Each adapter converts it to the same field. If the source omits it, we preserve that uncertainty.",
      ],
      [
        "Limit listing API calls",
        26,
        8,
        "Before fetching a page, the importer records an attempt in PostgreSQL. In this test ten workers compete for two slots. Only two succeed. A failed call still counts, and a retry needs another slot. Buyer searches use none.",
      ],
    ],
  },
  {
    title: "Search & ranking",
    beats: [
      [
        "The refined request",
        22,
        5,
        "Take a Tempe buyer who needs three bedrooms and would like four. We’ll follow just four indexed homes to make the order easy to see.",
      ],
      [
        "Structured intent",
        22,
        5,
        "ChatGPT produces a validated set of rules. A single field can appear as a requirement and a preference.",
      ],
      [
        "Separate priorities",
        24,
        6,
        "Three bedrooms are required. A fourth is worth two points. The park matters more, at three points.",
      ],
      [
        "Filter first",
        25,
        6,
        "Taylor Drive exceeds the price ceiling. It cannot appear as an exact match, even though it satisfies both preferences.",
      ],
      [
        "Weight the evidence",
        26,
        7,
        "These two preferences have five possible points. Missing evidence earns zero. A confirmed miss loses a tie against an unknown.",
      ],
      [
        "Reorder matches",
        30,
        6,
        "Sort by fit before pagination. Stable property and listing IDs break any remaining ties.",
      ],
      [
        "Explain the winner",
        22,
        7,
        "La Jolla earns all five points in this example. The score is preference fit. It cannot verify a dedicated office or a walking route.",
      ],
    ],
  },
  {
    title: "ChatGPT & MCP",
    beats: [
      ["The boundary", 21, 4, "ChatGPT interprets natural language. HomeMatch owns the facts and scoring."],
      [
        "Five read-only tools",
        21,
        5,
        "Three buyer actions plus coverage and connection checks. There is no public ingestion tool.",
      ],
      [
        "A structured request",
        27,
        6,
        "This is the complete initial search in one valid input shape. Later refinements send all the revised criteria.",
      ],
      [
        "Validate and run",
        24,
        4,
        "Zod validates the arguments. SearchService resolves market coverage before the backend builds a parameterized query.",
      ],
      [
        "Return the page",
        28,
        5,
        "The response includes structured data and short model text. Gallery URLs stay in widget metadata.",
      ],
      [
        "Show the result",
        24,
        5,
        "The widget renders the returned facts. Details can open inline. Selecting homes invokes compare_homes using stable IDs and the original criteria.",
      ],
    ],
  },
  {
    title: "Inside the code",
    beats: [
      [
        "The field registry",
        23,
        9,
        "The registry describes the choices shown in the editor and the checks exposed to ChatGPT. Three is the editor’s starting value. It only becomes a filter if the buyer asks for it.",
      ],
      [
        "From distance to rule",
        23,
        8,
        "A park within half a mile becomes one rule. The operator lte means at most. We preserve the priority from the request. The backend maps park to a stored distance in miles.",
      ],
      [
        "One field, two priorities",
        22,
        8,
        "This unit test checks the rules we derive from the same request. The operator gte means at least. Three bedrooms decide eligibility. A fourth adds points for a possible office.",
      ],
      [
        "Test with known homes",
        25,
        10,
        "The test creates a fresh PostGIS database, imports synthetic listings and runs the real search. A Tempe row is rejected during import. Two Scottsdale homes qualify. The cheapest has no confirmed bedroom count.",
      ],
      [
        "Move the limit by one dollar",
        25,
        7,
        "The $605,000 home qualifies exactly at the ceiling. Lower the cap one dollar and there are no eligible homes. This catches off-by-one mistakes. ChatGPT interpretation gets a separate live check.",
      ],
      [
        "Failure states",
        21,
        7,
        "An uncovered market needs different guidance from a search with zero matches. If the database fails, the tool returns an error instead of inventing inventory.",
      ],
    ],
  },
  {
    title: "What’s next",
    beats: [
      [
        "Future work",
        23,
        13,
        "Expand licensed coverage, evaluate ranking with buyer feedback and add route-based proximity. I’d split services only when measurement justifies it.",
      ],
      [
        "Closing",
        28,
        11,
        "Like HiringCafe, this starts with heterogeneous records and ends with a shortlist someone can understand. Invite reviewers to try the plugin and inspect the repository.",
      ],
    ],
  },
];

let cursor = 0,
  exportCursor = 0;
export const cues = chapters.flatMap(({ title, beats }, scene) =>
  beats.map(([label, frames, seconds, note], step) => {
    const start = cursor,
      exportStart = exportCursor;
    cursor += frames;
    exportCursor += seconds * FPS;
    if (!Number.isInteger(frames) || frames <= 0 || frames > seconds * FPS)
      throw Error("Invalid checkpoint " + label);
    return { title, scene, step, label, note, start, frame: cursor, exportStart, seconds };
  }),
);
export const scenes = chapters.map(({ title, beats }, scene) => {
  const first = cues.findIndex((c) => c.scene === scene),
    last = first + beats.length - 1;
  return { title, first, last, seconds: beats.reduce((sum, b) => sum + b[2], 0) };
});
export const duration = cursor + 1,
  exportDuration = exportCursor;
export const indexAt = (frame: number) =>
  Math.max(
    0,
    cues.findLastIndex((c) => c.start < frame),
  );
export function exportFrame(frame: number) {
  const cue = cues.findLast((c) => c.exportStart <= frame)!;
  return Math.min(cue.frame, cue.start + frame - cue.exportStart);
}
export type Action = "advance" | "back" | "prev" | "next" | "replay" | "reset" | "restart" | number;
export function destination(index: number, action: Action) {
  const { scene } = cues[index];
  if (typeof action === "number") return action;
  switch (action) {
    case "advance":
      return Math.min(index + 1, cues.length - 1);
    case "back":
      return Math.max(0, index - 1);
    case "prev":
      return scenes[Math.max(0, scene - 1)].first;
    case "next":
      return scenes[scene + 1]?.first ?? index;
    case "replay":
      return index;
    case "reset":
      return scenes[scene].first;
    case "restart":
      return 0;
  }
}
export const time = (seconds: number) =>
  Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
