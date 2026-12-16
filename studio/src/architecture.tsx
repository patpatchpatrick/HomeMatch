import { Database, FileStack, Terminal, Search, Server, MessagesSquare, type LucideIcon } from "lucide-react";
import {
  Badge,
  Frame,
  Line,
  ModuleLabel,
  Node,
  type Motion,
  box,
  panel,
  row,
  caps,
  lift,
  green,
  sky,
  dim,
  mono,
} from "./design";

function Overview({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="A modular monolith in TypeScript"
      source="Shared domain types   ·   One PostgreSQL database   ·   Separate import and HTTP entry points"
    >
      {["Prepare the index", "Answer a search"].map((label, i) => (
        <div
          key={label}
          style={{
            ...box(105, 302 + i * 315, 810),
            ...caps,
            ...lift(m.show(0, i * 0.2)),
            color: i ? green : sky,
          }}
        >
          {label}
        </div>
      ))}
      {(
        [
          [FileStack, "Providers", "Translate feeds"],
          [Terminal, "Ingestion", "Import + enrich"],
          [Database, "Storage", "Homes + offers"],
          [MessagesSquare, "Widget", "React in ChatGPT"],
          [Server, "MCP server", "Validate tool calls"],
          [Search, "Search", "Filter + rank"],
        ] as const
      ).map(([icon, label, sub], i) => (
        <Node
          key={label}
          x={105 + (i % 3) * 582}
          y={359 + Math.floor(i / 3) * 315}
          w={544}
          h={204}
          icon={icon}
          label={label}
          sub={sub}
          color={i < 3 ? sky : green}
          v={m.show(0, i * 0.075)}
        />
      ))}
    </Frame>
  );
}

export function WhyPostgres({ m }: { m: Motion }) {
  const reasons = [
    ["Structured filters", "Keep homes with 3+ bedrooms under $650,000."],
    ["Location with PostGIS", "Search within a radius and measure distances to parks."],
    ["Preference scoring", "Calculate a weighted score for each eligible home."],
    ["Sorting and pagination", "Sort all matches before returning the requested page."],
    ["One source of truth", "Search the same records the importer updates."],
  ];
  return (
    <Frame
      m={m}
      title="Why PostgreSQL and PostGIS?"
      source="SearchService → PropertySearchBackend → PostgresSearchBackend   ·   src/search/contracts.ts"
    >
      <ul style={{ ...box(110, 292, 1700), listStyle: "none", margin: 0, padding: 0 }}>
        {reasons.map(([label, detail], i) => (
          <li key={label} style={{ ...row, ...lift(m.show(m.step, i * 0.085)), height: 96, gap: 28 }}>
            <span style={{ width: 14, height: 14, borderRadius: "50%", background: green }} />
            <b style={{ width: 486, fontSize: 39, fontWeight: 620 }}>{label}</b>
            <span style={{ fontSize: 35, color: dim }}>{detail}</span>
          </li>
        ))}
      </ul>
      <div
        style={{
          ...box(110, 802, 1700),
          borderTop: "2px solid #354446",
          paddingTop: 30,
          ...lift(m.show(m.step, 0.46)),
        }}
      >
        <div style={{ ...caps, color: sky }}>When to revisit Elasticsearch</div>
        <div style={{ fontSize: 35, marginTop: 14 }}>
          When faster queries or richer text search justify running and syncing a second index.
        </div>
      </div>
    </Frame>
  );
}

function ReadModule({
  x,
  w,
  moduleLabel,
  icon,
  title,
  items,
  v,
  code = false,
}: {
  x: number;
  w: number;
  moduleLabel: string;
  icon: LucideIcon;
  title: string;
  items: string[];
  v: number;
  code?: boolean;
}) {
  return (
    <div style={{ ...box(x, 584, w, 333), ...panel, padding: "52px 24px 0", ...lift(v) }}>
      <ModuleLabel name={moduleLabel} color={green} />
      <div style={{ ...row, fontSize: 35, fontWeight: 630, marginBottom: 12 }}>
        <Badge icon={icon} size={54} />
        {title}
      </div>
      {items.map((item) => (
        <div
          key={item}
          style={{
            ...row,
            gap: 13,
            fontSize: code ? 25 : 27,
            fontFamily: code ? mono : undefined,
            color: dim,
            lineHeight: 1.46,
          }}
        >
          <span style={{ width: 7, height: 7, borderRadius: 8, background: green }} />
          <span>{item}</span>
        </div>
      ))}
    </div>
  );
}
const tools = ["search_homes", "get_home_details", "compare_homes", "get_coverage", "check_connection"];
export function Architecture({ m }: { m: Motion }) {
  const { step, show, p } = m;
  if (step === 0) return <Overview m={m} />;
  const pulse = (i: number) => (step === 6 ? p * 6 - i : undefined);
  return (
    <Frame
      m={m}
      title="High-level flows"
      source="* Repliers provides simulated Austin listings.   ·   Searches use the saved index without calling the listing providers."
    >
      <div style={{ ...box(105, 285, 880), ...caps, color: sky, ...lift(show(1)) }}>Before a search</div>
      <Node
        x={105}
        y={335}
        w={550}
        h={154}
        icon={FileStack}
        moduleLabel="Providers"
        color={sky}
        label="Listings and location"
        sub="RentCast, Repliers*, OSM, EPA"
        v={show(1)}
      />
      <Line x={665} y={411} w={119} v={show(2)} color={sky} pulse={step === 2 ? p : undefined} />
      <Node
        x={793}
        y={335}
        w={508}
        h={154}
        icon={Terminal}
        moduleLabel="Ingestion"
        color={sky}
        label="Import commands"
        sub="Save homes and nearby places"
        v={show(2, 0.15)}
      />
      <Line x={1311} y={411} w={114} v={show(3)} color={sky} pulse={step === 3 ? p : undefined} />
      <div
        style={{
          ...box(1435, 335, 380, 582),
          ...panel,
          padding: "54px 26px 24px",
          ...lift(show(3)),
          borderColor: step === 6 ? green : "#395355",
        }}
      >
        <ModuleLabel name="Storage" color={sky} />
        <Badge icon={Database} size={75} />
        <div style={{ fontSize: 42, fontWeight: 650, marginTop: 22 }}>PostgreSQL</div>
        <div style={{ fontSize: 30, color: dim, marginTop: 12 }}>PostGIS</div>
        <div
          style={{
            ...lift(show(4)),
            borderTop: "2px solid #354446",
            paddingTop: 30,
            marginTop: 44,
            fontSize: 31,
            lineHeight: 1.65,
          }}
        >
          Apply filters
          <br />
          Score preferences
          <br />
          Sort matches
          <br />
          Return a page
        </div>
      </div>
      <div style={{ ...box(105, 528, 1250), ...caps, ...row, color: green, ...lift(show(4)) }}>
        Search request →{" "}
        <span style={{ color: sky, opacity: show(6), marginLeft: 36 }}>← Ranked results</span>
      </div>
      <ReadModule
        x={105}
        w={405}
        icon={MessagesSquare}
        moduleLabel="Widget"
        title="ChatGPT"
        items={["Conversational search", "Interactive React UI"]}
        v={show(5)}
      />
      <ReadModule
        x={588}
        w={398}
        icon={Server}
        moduleLabel="MCP server"
        title="Read-only tools"
        items={tools}
        v={show(5)}
        code
      />
      <ReadModule
        x={1064}
        w={293}
        icon={Search}
        moduleLabel="Search"
        title="Matching"
        items={["Check coverage", "Build rules", "Explain fit"]}
        v={show(4)}
      />
      {[510, 986, 1357].map((x, i) => (
        <div key={x} style={box(0, 0, 1920)}>
          <Line x={x + 6} y={716} w={66} v={show(i === 2 ? 4 : 5)} pulse={pulse(i)} />
          <Line x={x + 72} y={776} w={-66} v={show(6)} color={sky} pulse={pulse(5 - i)} />
        </div>
      ))}
    </Frame>
  );
}
