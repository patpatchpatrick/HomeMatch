export const FPS = 30;
export const WIDTH = 1920,
  HEIGHT = 1080;

// Verified December 16, 2026. Refresh after both root Vitest suites pass.
// Excludes studio tests and manual ChatGPT rehearsals.
export const verifiedTests = 76 + 31; // npm test + npm run test:db

// Each row sets the manual animation length in frames and its total screen time
// in the silent export. Speaking time never controls the interactive player.
type Beat = [label: string, frames: number, seconds: number, note: string];
type Chapter = { title: string; layer?: "Import" | "Storage" | "Search" | "MCP" | "Widget"; beats: Beat[] };
const chapters: Chapter[] = [
  {
    title: "Cover",
    beats: [
      [
        "HomeMatch",
        31,
        4,
        "Introduce HomeMatch and switch to the live ChatGPT demo. When you return to this cover, press Advance to begin the approach.",
      ],
    ],
  },
  {
    title: "Approach",
    beats: [
      [
        "Research",
        126,
        9,
        "Before writing any code, I wanted to understand how people actually search for homes. I used ChatGPT to brainstorm approaches and researched existing home-search experiences like Zillow to identify common search patterns, property attributes and lifestyle considerations.",
      ],
      [
        "Understanding user intent",
        88,
        10,
        "One opportunity I identified was that people don't always describe what they're looking for in terms of traditional real estate filters. They describe their lifestyle. Someone working remotely might appreciate an extra bedroom, while someone with a large dog might prioritize a larger lot or nearby parks. ChatGPT gives us an opportunity to interpret that intent and translate it into measurable search criteria, while remaining transparent about any assumptions.",
      ],
      [
        "Requirements vs preferences",
        86,
        10,
        "I also wanted to distinguish between strict requirements and flexible preferences. If a buyer has a maximum budget, we shouldn't exceed it just because a property has other desirable features. But if they would prefer an extra bedroom, we should prioritize properties that have one without eliminating otherwise good matches. That distinction became a fundamental part of the search architecture.",
      ],
      [
        "Engineering requirements",
        66,
        8,
        "From that research, I established four core engineering requirements. The system needed to be extensible as we introduced new data sources, flexible enough to accommodate different user priorities, transparent about how results were ranked, and efficient enough to support repeated conversational searches without repeatedly calling external listing providers.",
      ],
      [
        "Transition to architecture",
        54,
        6,
        "With those requirements established, I designed HomeMatch as a modular monolith using TypeScript, with clear boundaries between data ingestion, storage, search and the ChatGPT experience. Let me walk you through how those pieces fit together.",
      ],
    ],
  },
  {
    title: "System architecture",
    beats: [
      [
        "One codebase, two paths",
        38,
        9,
        "These are the six parts of HomeMatch. I used one TypeScript codebase to share types and transactions. Imports and the read server start separately, without internal network calls or extra services to operate.",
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
    ],
  },
  {
    title: "Providers & ingestion",
    layer: "Import",
    beats: [
      [
        "Listing and location feeds",
        32,
        9,
        "I measured 3,223 Arizona sale records and 499 simulated Austin records in separate datasets. RentCast and Repliers supply listings. OSM and EPA add evidence independently. A search never spends listing quota.",
      ],
      [
        "One field from two feeds",
        24,
        8,
        "The two providers spell bedroom count differently. Each adapter converts it to the same field. If the source omits it, we preserve that uncertainty.",
      ],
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
        "The importer reserves a request before each page or retry, so a failed attempt counts. The adapter returns SaleRecord objects with property facts separate from price. Each page commits atomically.",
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
        "This is a possible licensed feed, not an existing connector. A new adapter can share budgeting and persistence. Display rights, matching homes across providers and reconciling delistings still need separate work.",
      ],
    ],
  },
  {
    title: "Database",
    layer: "Storage",
    beats: [
      [
        "Home versus offer",
        27,
        9,
        "Bedrooms describe a physical home. Price belongs to an offer that can change over time. The schema supports rentals, but the search only returns sales. Comparing a home with multiple eligible offers still requires disambiguation.",
      ],
      [
        "Source IDs and images",
        26,
        8,
        "How do I recognize this house next week? In property_sources I look up the provider and its ID to find our home ID. A photo belongs to the home and can also be tied to a particular listing.",
      ],
      [
        "Save the park distance",
        28,
        9,
        "For each home in the region, PostGIS finds mapped places within two miles and keeps the nearest in each category. For Juniper, that’s 0.14 miles from the home to the edge of Meyer Park. We save that distance so a follow-up can reuse it. EPA walkability comes from a separate import.",
      ],
      [
        "Reimport the same listing",
        45,
        9,
        "In this test the same listing comes back at $605,000. We update its price and keep one home. PostgreSQL also tracks which cities we cover, whether the import finished and how many provider calls we’ve attempted. Counting before each call keeps retries within budget.",
      ],
      [
        "Why PostgreSQL?",
        23,
        10,
        "Most questions are about facts and distances. PostgreSQL and PostGIS can filter, score and order the homes before returning a page. A second index needs hosting and synchronization. SearchService uses a backend interface, so I can evaluate Elasticsearch if measured latency or text search needs justify that cost.",
      ],
    ],
  },
  {
    title: "Field registry",
    layer: "Search",
    beats: [
      [
        "Field definitions",
        22,
        6,
        "One field can support several comparisons. For bedrooms I can ask for at least three, at most four or exactly three. Pool takes yes or no. The tool and the React editor share these definitions.",
      ],
      [
        "Named filters",
        35,
        9,
        "A shortcut picks one comparison. The minimum in minBedrooms already means at least. For exactly three, ChatGPT sends bedrooms with eq and a value of three. Explicit rules can also carry preference priorities.",
      ],
      [
        "From rules to fit",
        26,
        8,
        "The server maps each field to a trusted SQL expression and binds the target value. Juniper passes both requirements. Its nearby park earns three points, but it misses the two for a fourth bedroom. That gives us three out of five. Now watch how that changes the order of the homes.",
      ],
    ],
  },
  {
    title: "Search & ranking",
    layer: "Search",
    beats: [
      [
        "The Tempe request",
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
        "The buyer values the park more. In this request ChatGPT gives the park high priority and the fourth bedroom medium priority. Buyers can change either priority in the widget.",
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
        "The park is worth three points and the fourth bedroom is worth two. Together they give every eligible home a chance to earn five points.",
      ],
      [
        "Reorder matches",
        30,
        6,
        "Sort by fit before pagination. Stable property and listing IDs break any remaining ties.",
      ],
      [
        "Explain the fit",
        22,
        7,
        "La Jolla earns all five points in this example. The score is preference fit. It cannot verify a dedicated office or a walking route.",
      ],
      [
        "Why Juniper earns 60",
        31,
        10,
        "Why sixty when only one of two preferences matched? The buyer cares more about the park. Juniper earns all three park points and zero of the two bedroom points. Three out of five is sixty percent. Both facts are known. If we lacked park data, we’d label the distance unknown and award no park points.",
      ],
      [
        "Page after ordering",
        36,
        10,
        "TypeScript builds a parameterized SQL query for each search. The scoring functions generate SQL expressions and PostgreSQL evaluates them. Those functions could move to a dedicated file without changing where scores are computed. This shortened example shows the Tempe values directly. All 206 eligible homes compete for six spots. A tie favors less weight in confirmed misses, then stable IDs. Only after we pick the page do we fetch its gallery links.",
      ],
    ],
  },
  {
    title: "ChatGPT & MCP",
    layer: "MCP",
    beats: [
      [
        "Buyer actions",
        25,
        9,
        "Search gives ChatGPT evidence for a page. A separate detail request can target an offer. Comparing two or three properties uses stable IDs and the original criteria.",
      ],
      [
        "Support tools",
        24,
        6,
        "Coverage provides market limits, counts and sync times. The connection check only verifies transport. Neither tool can trigger ingestion.",
      ],
      [
        "One canonical search",
        36,
        10,
        "These are the four rules behind the Tempe example. The city scopes the query. The budget and minimum are strict. Park and fourth bedroom use different weights.",
      ],
      [
        "Why ask for a fourth bedroom?",
        32,
        10,
        "We tell ChatGPT to label measurable stand-ins. The tool schema pairs bedrooms with office space. For a buyer who needs three bedrooms and would like an office, ChatGPT can suggest four. The model chooses the target. The proxyFor label explains the choice and adds no points. If a dedicated office is mandatory, we disclose that we can’t verify it.",
      ],
      [
        "Validate and run",
        30,
        6,
        "TypeScript helps when I write code. Zod checks what actually arrives. I use the same schema to tell ChatGPT which inputs are allowed and reject invalid calls, like a fractional bedroom count. The service resolves coverage before PostgreSQL runs the search.",
      ],
      [
        "Three response channels",
        30,
        8,
        "The model receives structured facts and concise text. The widget also gets gallery URLs in metadata, keeping the conversation small.",
      ],
      [
        "A real search response",
        31,
        7,
        "This is a shortened result from our local MCP client. There are six homes on the page. The first scored one, which the widget shows as 100 out of 100. Follow its listing ID down to the empty gallery in widget metadata. The card can still show price, facts and fit.",
      ],
    ],
  },
  {
    title: "React & ChatGPT",
    layer: "Widget",
    beats: [
      [
        "Host to React",
        36,
        9,
        "ChatGPT delivers the tool result through the MCP Apps bridge. The widget checks the fields and matches photos to homes by listing ID. React draws a card for each home and keeps the current page and selected IDs in the widget. Opening details uses the returned data. Changing a filter calls search_homes again.",
      ],
      [
        "Inline evidence",
        28,
        8,
        "This is the current widget in a local test host using indexed Tempe data. It exercises the same MCP tools. A signed-in conversation separately tests model interpretation. The card expands from returned evidence.",
      ],
      [
        "Refine, then resync",
        45,
        12,
        "Making the park mandatory reduced 206 results to 191. Changing only the cap brought back 13. Each edit sends all rules, clears selection and resets the page. The bridge sends visible numbers, stable IDs and selections back. A failed update shows a warning.",
      ],
      [
        "Compare the trade-off",
        31,
        10,
        "The first and third homes both fit. One saves $35,100. The other adds 279 square feet and is nearer the park. Using IDs and the revised criteria keeps the comparison meaningful after reordering.",
      ],
    ],
  },
  {
    title: "Testing Strategy",
    beats: [
      [
        "Testing pyramid",
        86,
        11,
        "I took a layered approach to testing, covering individual business rules, database queries, and MCP tool integration. The UI gets automated and manual checks.",
      ],
      [
        "Automated results",
        39,
        7,
        `All ${verifiedTests} automated tests passed. I check conversational search manually in ChatGPT, separately from that count.`,
      ],
    ],
  },
  {
    title: "Error Handling",
    beats: [
      ["Search request", 22, 4, "Error handling was especially important for maintaining user trust."],
      [
        "Four outcomes",
        80,
        8,
        "No matches, unsupported markets, missing information and infrastructure failures each need a different response. For a system error, we suggest retrying.",
      ],
      [
        "Protect buyer intent",
        26,
        6,
        "We validate inputs, handle provider failures, limit API calls and save each imported page in a transaction.",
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
        "I’d expand licensed coverage and test the ranking against buyers’ shortlists. For reliability, I’d simulate a timeout after a buyer changes the budget. Can they retry with the new budget and all their other filters intact?",
      ],
      [
        "Closing",
        28,
        11,
        "The product parallel I see with Hiring.Cafe is normalizing heterogeneous records, retrieving eligible candidates, ranking by user priorities and explaining trade-offs. Invite reviewers to try the endpoint and inspect the code. Stop recording here. The appendix is optional.",
      ],
    ],
  },
  {
    title: "Appendix · code & tests",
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
      [
        "Limit listing API calls",
        26,
        8,
        "Before fetching a page, the importer records an attempt in PostgreSQL. In this test ten workers compete for two slots. Only two succeed. A failed call still counts, and a retry needs another slot. Buyer searches use none.",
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
  return {
    title,
    layer: chapters[scene].layer,
    first,
    last,
    seconds: beats.reduce((sum, b) => sum + b[2], 0),
  };
});
export const duration = cursor + 1,
  exportDuration = cues[scenes.at(-1)!.first].exportStart; // The appendix is manual only.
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
