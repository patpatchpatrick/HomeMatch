import {
  Server,
  Database,
  MessagesSquare,
  FileStack,
  MapPin,
  Layers,
  House,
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
  mono,
  box,
  row,
  center,
  panel,
  lift,
} from "./design";
import { assets } from "../.generated/assets";
import { ProviderFields, Budget } from "./walkthrough";

export function Ingestion({ m }: { m: Motion }) {
  const { show, step } = m;
  if (step === 5) return <ProviderFields m={m} />;
  if (step === 6) return <Budget m={m} />;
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
      <Frame
        m={m}
        title="One response powers the card"
        source="HomeMatch widget capture   ·   Tempe, AZ   ·   Partial RentCast snapshot   ·   Dec 15, 2026"
      >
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
          <div
            style={{
              ...box(1095, 287, 608, 645),
              overflow: "hidden",
              borderRadius: 25,
              boxShadow: "0 28px 76px #0006,0 0 0 2px #3b4748",
            }}
          >
            <img style={{ display: "block", width: "100%" }} src={assets.result} />
          </div>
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
