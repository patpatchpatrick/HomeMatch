import {
  Database,
  FileStack,
  Terminal,
  Search,
  Server,
  Layers,
  MessagesSquare,
  MapPin,
  ListFilter,
  type LucideIcon,
} from "lucide-react";
import {
  Badge,
  Frame,
  Line,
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
          [FileStack, "Providers", "Translate external records"],
          [Terminal, "Ingestion", "Import and enrich homes"],
          [Database, "Storage", "Save homes and listings"],
          [MessagesSquare, "Widget", "Interact inside ChatGPT"],
          [Server, "MCP server", "Validate tool calls"],
          [Search, "Search", "Filter, rank and explain"],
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

function WhyPostgres({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="Why PostgreSQL and PostGIS?"
      source="Revisit a dedicated search engine if measured latency or full-text search needs justify it."
    >
      {(
        [
          [Layers, "One source of truth", "Keep property facts, listing prices and source IDs together."],
          [ListFilter, "Structured search", "Filter by budget and bedrooms. Rank before paging."],
          [MapPin, "Distance queries", "Check a radius and measure distances to mapped parks."],
        ] as const
      ).map(([icon, title, text], i) => (
        <div
          key={title}
          style={{
            ...box(105, 310 + i * 164, 1710, 147),
            ...lift(m.show(m.step, i * 0.12)),
            ...row,
            borderBottom: "2px solid #2d4143",
          }}
        >
          <Badge icon={icon} size={78} />
          <div style={{ fontSize: 41, fontWeight: 620, width: 490, marginLeft: 16 }}>{title}</div>
          <div style={{ fontSize: 34, color: dim, width: 1040 }}>{text}</div>
        </div>
      ))}
      <div style={{ ...box(110, 860, 1700), fontSize: 38, color: green, ...lift(m.show(m.step, 0.4)) }}>
        One database keeps the search in sync with each import.
      </div>
    </Frame>
  );
}

function ReadModule({
  x,
  w,
  icon,
  title,
  items,
  v,
  code = false,
}: {
  x: number;
  w: number;
  icon: LucideIcon;
  title: string;
  items: string[];
  v: number;
  code?: boolean;
}) {
  return (
    <div style={{ ...box(x, 584, w, 333), ...panel, padding: "26px 24px", ...lift(v) }}>
      <div style={{ ...row, fontSize: 35, fontWeight: 630, marginBottom: 18 }}>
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
            lineHeight: 1.52,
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
  if (step === 7) return <WhyPostgres m={m} />;
  const pulse = (i: number) => (step === 6 ? p * 6 - i : undefined);
  return (
    <Frame
      m={m}
      title="High-level flows"
      source="* Repliers provides simulated Austin listings.   ·   Searches use the saved index without calling the listing providers."
    >
      <div style={{ ...box(105, 285, 880), ...caps, color: sky, ...lift(show(1)) }}>Offline import</div>
      <Node
        x={105}
        y={335}
        w={550}
        h={154}
        icon={FileStack}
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
        color={sky}
        label="Import commands"
        sub="Normalize, save and enrich"
        v={show(2, 0.15)}
      />
      <Line x={1311} y={411} w={114} v={show(3)} color={sky} pulse={step === 3 ? p : undefined} />
      <div
        style={{
          ...box(1435, 335, 380, 582),
          ...panel,
          padding: "38px 30px",
          ...lift(show(3)),
          borderColor: step === 6 ? green : "#395355",
        }}
      >
        <Badge icon={Database} size={75} />
        <div style={{ fontSize: 42, fontWeight: 650, marginTop: 22 }}>PostgreSQL</div>
        <div style={{ fontSize: 30, color: dim, marginTop: 12 }}>PostGIS</div>
        <div
          style={{
            ...lift(show(4)),
            borderTop: "2px solid #354446",
            paddingTop: 30,
            marginTop: 60,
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
        title="ChatGPT"
        items={["Conversational search", "Interactive React UI"]}
        v={show(5)}
      />
      <ReadModule x={588} w={398} icon={Server} title="MCP server" items={tools} v={show(5)} code />
      <ReadModule
        x={1064}
        w={293}
        icon={Search}
        title="Search"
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
