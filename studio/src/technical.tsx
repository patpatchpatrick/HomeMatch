import {
  Server,
  Database,
  MessagesSquare,
  FileStack,
  Terminal,
  MapPin,
  Layers,
  House,
  ArrowRight,
  ShieldCheck,
  Search,
  CodeXml,
} from "lucide-react";
import {
  Frame,
  Tag,
  Node,
  Badge,
  Line,
  type Motion,
  green,
  sky,
  dim,
  white,
  mono,
  box,
  row,
  center,
  panel,
  caps,
  lift,
} from "./design";
import { excerpts } from "../.generated/assets";
import { credit, Shot } from "./story";

export function Architecture({ m }: { m: Motion }) {
  const { show, step, p } = m;
  const pulse = (i: number) => (step === 5 ? p * 6 - i : undefined);
  return (
    <Frame
      m={m}
      title="Prepare once. Search on every turn."
      source="* Repliers provides simulated Austin listings.   ·   The search runs without a listing API call."
    >
      <div style={{ ...box(103, 319, 800), ...caps, color: sky, ...lift(show(0)) }}>Offline import</div>
      <Node
        x={103}
        y={386}
        w={522}
        icon={FileStack}
        color={sky}
        label="Listings + location"
        sub="RentCast, Repliers*, OSM, EPA"
        v={show(0)}
      />
      <Line x={634} y={468} w={126} color={sky} v={show(1)} />
      <Node
        x={769}
        y={386}
        w={492}
        icon={Terminal}
        color={sky}
        label="Ingestion CLI"
        sub="Normalize, save, enrich"
        v={show(1, 0.12)}
      />
      <Line x={1270} y={468} w={116} color={sky} v={show(2)} pulse={step === 2 ? p : undefined} />
      <div
        style={{
          ...box(1395, 386, 420, 470),
          ...panel,
          ...lift(show(2)),
          padding: "46px 40px",
          borderColor: step === 5 ? green : "#385552",
        }}
      >
        <Badge icon={Database} size={78} />
        <div style={{ fontSize: 44, fontWeight: 650, marginTop: 24 }}>PostgreSQL</div>
        <div style={{ fontSize: 30, color: dim, marginTop: 10 }}>PostGIS · GiST</div>
        <div
          style={{
            ...lift(show(3)),
            borderTop: "2px solid #354446",
            paddingTop: 28,
            marginTop: 46,
            fontSize: 32,
            lineHeight: 1.6,
          }}
        >
          Filter → Rank
          <br />
          Sort → Page
        </div>
      </div>
      <div style={{ ...box(103, 620, 900), ...caps, color: green, ...lift(show(3)) }}>Read-only request</div>
      {(
        [
          [MessagesSquare, "ChatGPT", "User intent"],
          [Server, "MCP server", "Validate tools"],
          [Search, "SearchService", "Check coverage"],
        ] as const
      ).map(([icon, label, sub], i) => {
        const x = 103 + 430 * i;
        return (
          <div key={label} style={box(0, 0, 1920)}>
            <Node x={x} y={692} w={340} icon={icon} label={label} sub={sub} v={show(i === 2 ? 3 : 4)} />
            <Line x={x + 347} y={748} w={76} v={show(i === 2 ? 3 : 4)} pulse={pulse(i)} />
            <Line x={x + 423} y={807} w={-76} v={show(5)} color={sky} pulse={pulse(5 - i)} />
          </div>
        );
      })}
      <div style={{ ...box(104, 891, 1150), ...row, ...lift(show(5)), color: sky, fontSize: 29 }}>
        ← Ranked page with match evidence
      </div>
    </Frame>
  );
}

export function Ingestion({ m }: { m: Motion }) {
  const { show, step } = m;
  return (
    <Frame
      m={m}
      title="How a listing becomes searchable"
      source="Partial RentCast snapshot   ·   Straight-line miles   ·   © OpenStreetMap contributors   ·   EPA National Walkability Index, block group"
    >
      {(
        [
          [FileStack, "RentCast", "Sale listing"],
          [Layers, "Normalize", "Property + offer"],
          [Database, "Upsert", "Provider + ID"],
          [MapPin, "Enrich", "Places + area"],
        ] as const
      ).map(([icon, label, sub], i) => (
        <div key={label} style={box(0, 0, 1920)}>
          {i > 0 && <Line x={29 + i * 452} y={403} w={67} v={show(i)} pulse={i === step ? m.p : undefined} />}
          <Node
            x={103 + i * 452}
            y={321}
            w={358}
            icon={icon}
            label={label}
            sub={sub}
            v={show(i)}
            active={i === step}
          />
        </div>
      ))}
      <div style={{ ...box(104, 562, 1710, 252), ...panel, ...row, padding: "0 45px", ...lift(show(0)) }}>
        <Badge icon={House} size={94} />
        {[
          ["2612 S Juniper St", "Tempe, Arizona", "$486,000"],
          ["Property", "3 beds · 2 baths", "1,430 sq ft"],
          ["Source link", "RentCast", "Stable ID"],
          ["Nearby", "Meyer Park · 0.14 mi", "EPA 18.33 / 20"],
        ].map(([a, b, c], i) => (
          <div
            key={a}
            style={{
              width: 376,
              paddingLeft: i ? 40 : 10,
              borderLeft: i ? "2px solid #354547" : "",
              ...lift(show(i)),
            }}
          >
            <div style={{ fontSize: 33, fontWeight: 640 }}>{a}</div>
            <div style={{ fontSize: 31, marginTop: 18, color: dim }}>{b}</div>
            <div style={{ fontSize: 30, marginTop: 12, color: i === 3 ? green : dim }}>{c}</div>
          </div>
        ))}
      </div>
      <div style={{ ...box(105, 858, 1700), ...row, fontSize: 32, ...lift(show(4)) }}>
        <Tag>SaleProvider</Tag> A new licensed feed can plug into the same import flow.
      </div>
    </Frame>
  );
}

const request = `{
  "cities": [{ "city": "Tempe", "state": "AZ" }],
  "minBedrooms": 3, "maxPrice": 650000,
  "nearby": [{
    "category": "park", "maxMiles": 0.5,
    "importance": "high"
  }]
}`;
export function Integration({ m }: { m: Motion }) {
  const { show, step, p } = m;
  if (step === 5)
    return (
      <Frame m={m} title="One response powers the card" source={credit}>
        <div style={{ ...box(107, 363, 760), ...lift(show(5)) }}>
          <Tag>
            <CodeXml />
            React widget
          </Tag>
          <div style={{ fontSize: 60, lineHeight: 1.24, margin: "36px 0" }}>
            Open details inline.
            <br />
            Compare by property ID.
          </div>
          <div style={{ fontSize: 36, color: dim, lineHeight: 1.44 }}>
            Both views keep the buyer’s original search criteria.
          </div>
        </div>
        <div style={lift(show(5))}>
          <Shot name="result" x={1095} y={287} w={608} h={645} />
        </div>
      </Frame>
    );
  return (
    <Frame
      m={m}
      title="What crosses the MCP boundary?"
      source="Streamable HTTP   ·   /mcp   ·   Read-only tools"
    >
      <Node
        x={105}
        y={306}
        w={500}
        label="ChatGPT"
        sub="Understand the request"
        icon={MessagesSquare}
        v={show(0)}
      />
      <Node x={1315} y={306} w={500} label="HomeMatch" sub="Validate and search" icon={Server} v={show(0)} />
      <div style={{ ...box(620, 297, 680), ...center, color: green, fontSize: 29, ...lift(show(2)) }}>
        search_homes
      </div>
      <Line x={625} y={357} w={670} v={show(2)} pulse={step === 2 ? p : undefined} />
      <Line x={1295} y={413} w={-670} v={show(4)} pulse={step === 4 ? p : undefined} color={sky} />
      <div style={{ ...box(620, 435, 680), ...center, color: sky, fontSize: 29, ...lift(show(4)) }}>
        Ranked homes + evidence
      </div>
      <div style={{ ...box(105, 555, 566), ...lift(show(1)) }}>
        {["search_homes", "get_home_details", "compare_homes", "get_coverage", "check_connection"].map(
          (tool, i) => (
            <div
              key={tool}
              style={{
                ...row,
                fontFamily: mono,
                fontSize: 32,
                color: i === 0 ? green : dim,
                height: 72,
                borderBottom: "1px solid #344144",
              }}
            >
              {tool}
            </div>
          ),
        )}
      </div>
      {step === 2 && (
        <div
          style={{
            ...box(724, 533, 1091, 400),
            ...panel,
            whiteSpace: "pre",
            fontFamily: mono,
            fontSize: 30,
            lineHeight: 1.38,
            padding: 32,
            ...lift(show(2)),
          }}
        >
          {request}
        </div>
      )}
      {step === 3 && (
        <div style={{ ...box(752, 564, 1062), ...lift(show(3)) }}>
          <Node x={0} y={80} w={420} label="Zod" sub="Validate criteria" icon={ShieldCheck} />
          <Line x={432} y={163} w={122} pulse={p} />
          <Node
            x={564}
            y={80}
            w={490}
            label="SearchService"
            sub="Query indexed records"
            icon={Search}
            active
          />
        </div>
      )}
      {step === 4 && (
        <div style={{ ...box(755, 555, 1060, 360), ...panel, padding: 40, ...lift(show(4)) }}>
          {["structuredContent", "content", "_meta"].map((key, i) => (
            <div key={key} style={{ ...row, height: 91, fontSize: 31 }}>
              <span style={{ color: sky, fontFamily: mono, width: 435 }}>{key}</span>
              {["Homes, criteria and fit", "Summary for ChatGPT", "Widget gallery data"][i]}
            </div>
          ))}
        </div>
      )}
    </Frame>
  );
}
export function Engineering({ m }: { m: Motion }) {
  const { step, show } = m;
  if (step === 0)
    return (
      <Frame
        m={m}
        title="A modular monolith in TypeScript"
        source="One PostgreSQL database   ·   Shared contracts   ·   Two entry points"
      >
        {(
          [
            [FileStack, "Providers", "Map external fields"],
            [Terminal, "Ingestion", "Control API spend"],
            [Database, "Persistence", "PostgreSQL + PostGIS"],
            [Search, "Search", "Filter and rank"],
            [Server, "MCP", "Expose read-only tools"],
            [Layers, "Widget", "Render the result"],
          ] as const
        ).map(([icon, label, sub], i) => (
          <Node
            key={label}
            x={105 + (i % 3) * 580}
            y={350 + Math.floor(i / 3) * 260}
            w={548}
            h={222}
            label={label}
            sub={sub}
            icon={icon}
            v={show(0, i * 0.07)}
            active={i === 3}
          />
        ))}
      </Frame>
    );
  if (step === 5)
    return (
      <Frame
        m={m}
        title="An empty page can mean different things"
        source="SearchService outcomes   ·   Errors travel separately through MCP"
      >
        {["No eligible homes", "Outside coverage", "Unverifiable requirement", "Query failed"].map(
          (state, i) => (
            <div
              key={state}
              style={{
                ...row,
                ...box(105, 310 + i * 153, 1710, 132),
                ...lift(show(5, i * 0.1)),
                borderBottom: "2px solid #344246",
                fontSize: 39,
              }}
            >
              <div style={{ width: 645 }}>{state}</div>
              <ArrowRight color={green} size={40} />
              <div style={{ marginLeft: 62, color: dim }}>
                {
                  [
                    "Offer a change to the search",
                    "Suggest indexed markets",
                    "Explain the missing evidence",
                    "Return a tool error",
                  ][i]
                }
              </div>
            </div>
          ),
        )}
      </Frame>
    );
  const block = excerpts[Math.max(0, step - 2)];
  const size = Math.min(30, Math.floor(1540 / Math.max(...block.lines.map((l) => l.length)) / 0.61));
  const height = 538 / block.lines.length;
  const v = step === 2 ? 1 : show(step);
  return (
    <Frame
      m={m}
      title={
        [
          "",
          "Inside the search backend",
          "Require proof. Weight preferences.",
          "Reserve quota before each request",
          "Test the hard constraints",
        ][step]
      }
    >
      <div
        style={{
          ...box(105, 295, 1710, 663),
          ...panel,
          overflow: "hidden",
          opacity: v,
          transform: `scale(${0.88 + 0.12 * v})`,
          transformOrigin: "24% 80%",
          fontFamily: mono,
          letterSpacing: "normal",
        }}
      >
        <div
          style={{
            ...row,
            height: 83,
            background: "#212e32",
            paddingLeft: 42,
            color: sky,
            fontSize: 29,
            marginBottom: 20,
          }}
        >
          <CodeXml size={36} />
          {block.path}
        </div>
        {block.lines.map((line, i) => {
          const highlight = step > 1 && block.focus.includes(i + 1);
          return (
            <div
              key={i}
              style={{
                ...row,
                height,
                fontSize: size,
                color: highlight ? white : "#c0cdcf",
                borderLeft: "6px solid " + (highlight ? green : "transparent"),
                background: highlight ? `rgba(66,217,144,${0.14 * show(step)})` : "",
                whiteSpace: "pre",
              }}
            >
              <span
                style={{
                  width: 92,
                  textAlign: "right",
                  color: highlight ? green : "#849699",
                  marginRight: 12,
                }}
              >
                {block.first + i}
              </span>
              <span>
                {line
                  .split(
                    /(\b(?:if|else|const|await|async|expect|WITH|AS|SET|INSERT INTO|WHERE|SELECT|RETURNING|UPDATE|ON CONFLICT)\b)/,
                  )
                  .map((part, j) => (
                    <span key={j} style={{ color: j % 2 ? sky : undefined }}>
                      {part}
                    </span>
                  ))}
              </span>
            </div>
          );
        })}
      </div>
    </Frame>
  );
}
