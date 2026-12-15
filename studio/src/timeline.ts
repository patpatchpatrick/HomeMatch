export const FPS = 30;
export const WIDTH = 1920,
  HEIGHT = 1080;
export const prompts = [
  "Find homes in Tempe, Arizona with at least three bedrooms and a price up to $650,000. A park within half a mile is a strong preference.",
  "I work remotely. Give a fourth bedroom medium priority as a possible office. Keep the park more important and keep my other criteria.",
  "Compare the first and third homes for my priorities. What would I give up by picking the cheaper home?",
];

// Each row sets the manual animation length in frames and its total screen time
// in the silent export. Speaking time never controls the interactive player.
type Beat = [label: string, frames: number, seconds: number, note: string, prompt?: number];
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
        "I built HomeMatch for HiringCafe. Describe the home you want in ChatGPT, then see which trade-offs each match involves.",
      ],
    ],
  },
  {
    title: "Product demo",
    beats: [
      [
        "The first question",
        23,
        13,
        "Switch OBS to the ChatGPT window now, or continue through the offline captures. Select HomeMatch in a fresh chat.",
        0,
      ],
      [
        "Ranked homes",
        24,
        16,
        "Show the count and the first card. The budget and bedroom floor are firm. A nearby park is a preference. Coverage is a partial Tempe sales snapshot.",
      ],
      [
        "Inside a home",
        22,
        15,
        "Open View property details, then Around this home. Point out the unknown pool status. The EPA index measures an area and park distances are straight-line.",
      ],
      [
        "Refine the search",
        28,
        20,
        "Ask for an extra bedroom. An office is an interpretation, so disclose it. Watch the order change while the budget and location stay fixed.",
        1,
      ],
      [
        "Compare the shortlist",
        27,
        18,
        "Compare the new first and third results. Show how two homes can earn the same fit while differing on cost, space and park distance.",
        2,
      ],
      [
        "Back from ChatGPT",
        22,
        6,
        "For a live demo, jump directly here before switching OBS back to the presentation. The next scene follows the query through the system.",
      ],
    ],
  },
  {
    title: "System architecture",
    beats: [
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
        "The CLI owns request budgets and normalization. Enrichment is a separate offline pass.",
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
        "ChatGPT supplies the intent. The read-only MCP tools validate inputs and call the same search service used by the widget.",
      ],
      [
        "Follow one request",
        54,
        11,
        "Trace the request into PostgreSQL and the ranked page back to ChatGPT. Search reads the prepared index, so a follow-up needs no listing API call.",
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
        "Follow the Juniper Street property from the initial Tempe search. This is a partial RentCast snapshot.",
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
    ],
  },
  {
    title: "Search & ranking",
    beats: [
      [
        "The refined request",
        22,
        5,
        "Return to the same Tempe search. We’ll follow just four indexed homes to make the order easy to see.",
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
        "One TypeScript project",
        23,
        7,
        "One repository with separate CLI and HTTP entry points. Keeping providers, search and presentation separate keeps this prototype easy to change.",
      ],
      [
        "Search backend",
        23,
        9,
        "Open the actual PostgresSearchBackend. The field registry determines allowed operators and SQL expressions.",
      ],
      [
        "Requirements and weights",
        20,
        10,
        "IS DISTINCT FROM 1 excludes both failed and unknown requirements. Weighted points use zero for missing evidence. The tie-break counts confirmed misses separately.",
      ],
      [
        "Request budget",
        26,
        10,
        "One database statement reserves quota before each request, including retries. The conditional update protects the last available attempt even under concurrency.",
      ],
      [
        "Hard-filter tests",
        25,
        10,
        "The integration suite uses a separate PostGIS database. Show the over-budget, missing bedroom and unsupported-feature checks. These test structured search. ChatGPT interpretation needs its own rehearsal.",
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
  beats.map(([label, frames, seconds, note, prompt], step) => {
    const start = cursor,
      exportStart = exportCursor;
    cursor += frames;
    exportCursor += seconds * FPS;
    if (!Number.isInteger(frames) || frames <= 0 || frames > seconds * FPS)
      throw Error("Invalid checkpoint " + label);
    return { title, scene, step, label, note, prompt, start, frame: cursor, exportStart, seconds };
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
