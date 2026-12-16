import { assets } from "../.generated/assets";
import { request } from "./tempe-request";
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
  Plus,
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

import { ProviderFields } from "./walkthrough";

export function Ingestion({ m }: { m: Motion }) {
  if (m.step === 0) return <Sources m={m} />;
  if (m.step === 1) return <ProviderFields m={m} />;
  const step = m.step - 2;
  const show = (i: number, delay = 0) => m.show(i + 2, delay);
  return (
    <Frame
      m={m}
      title="How a listing becomes searchable"
      source="Partial RentCast snapshot   ·   Straight-line miles   ·   © OpenStreetMap contributors   ·   EPA National Walkability Index, block group"
    >
      {(
        [
          [FileStack, "RentCast", "Sale listing"],
          [Layers, "Normalize", "SaleRecord"],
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
        <Tag>
          <Plus /> Future licensed MLS
        </Tag>
        <Line x={391} y={32} w={151} v={show(4, 0.1)} pulse={m.p} />
        <span style={{ marginLeft: 226, ...lift(show(4, 0.3)) }}>SaleProvider.fetchPage → shared import</span>
      </div>
    </Frame>
  );
}

function Sources({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="Two ways to add evidence"
      source="December 15, 2026   ·   Partial Arizona snapshot   ·   Simulated Austin listings   ·   These counts do not verify availability."
    >
      {[
        [
          "Listing adapters",
          "RentCast · 3,223 Arizona records",
          "Repliers · 499 Austin samples",
          "SaleRecord",
          "Budgeted pages + retries",
        ],
        [
          "Location feeds",
          "OpenStreetMap · parks and places",
          "EPA · block group walkability",
          "Enrichment",
          "Stored distance + area facts",
        ],
      ].map(([label, a, b, title, sub], i) => (
        <div key={label} style={{ ...box(104, 305 + i * 322, 1710, 255), ...lift(m.show(0, i * 0.26)) }}>
          <div style={{ ...box(0, 0, 900, 254), ...panel, padding: 39 }}>
            <div style={{ color: i ? green : sky, fontWeight: 640, fontSize: 32, marginBottom: 20 }}>
              {label}
            </div>
            <div style={{ fontSize: 37, lineHeight: 1.55 }}>
              {a}
              <br />
              {b}
            </div>
          </div>
          <Line
            x={921}
            y={126}
            w={201}
            v={m.show(0, 0.15 + i * 0.22)}
            color={i ? green : sky}
            pulse={m.p * 2 - i}
          />
          <Node
            x={1149}
            y={25}
            w={552}
            h={201}
            icon={i ? MapPin : Layers}
            label={title}
            sub={sub}
            v={m.show(0, 0.2 + i * 0.23)}
            color={i ? green : sky}
          />
        </div>
      ))}
    </Frame>
  );
}

const actions = [
  ["search_homes", "Cities, rules, sort + page", "Ranked homes, coverage + evidence"],
  ["get_home_details", "Property ID + optional listing ID", "Indexed facts + photo count"],
  ["compare_homes", "2–3 property IDs + full criteria", "Fit, differences + takeaway"],
  ["get_coverage", "{}", "Markets, counts, sync times + limits"],
  ["check_connection", "{}", "Connected · transport only"],
];
export function Integration({ m }: { m: Motion }) {
  const { step, show, p } = m;
  if (step === 6) return <SearchResponse m={m} />;
  if (step < 2)
    return (
      <Frame
        m={m}
        title="HomeMatch MCP tools"
        source="Read-only access   ·   Streamable HTTP at /mcp   ·   Imports run separately."
      >
        <div style={{ ...box(105, 318, 1700), ...row, fontSize: 28, color: dim }}>
          <span style={{ width: 431 }}>Tool</span>
          <span style={{ width: 565 }}>Input</span>Output
        </div>
        {actions.map(([name, input, output], i) => (
          <div
            key={name}
            style={{
              ...box(105, 369 + i * 108 + (i >= 3 ? 30 : 0), 1710, 104),
              ...row,
              borderTop: "1px solid #364648",
              fontSize: 31,
              ...lift(show(i < 3 ? 0 : 1, i * 0.09)),
            }}
          >
            <span style={{ width: 431, color: i < 3 ? green : sky, fontFamily: mono }}>{name}</span>
            <span style={{ width: 565 }}>{input}</span>
            <span style={{ color: dim }}>{output}</span>
          </div>
        ))}
      </Frame>
    );
  return (
    <Frame
      m={m}
      title="What crosses the MCP boundary?"
      source={
        step === 3
          ? "src/mcp/search.ts   ·   src/search/schema.ts   ·   A required dedicated office would need separate verification."
          : "src/mcp/search.ts   ·   ChatGPT interprets the request. SearchService checks the index."
      }
    >
      <Node
        x={105}
        y={312}
        w={500}
        label="ChatGPT"
        sub="Understand the request"
        icon={MessagesSquare}
        v={show(2)}
      />
      <Node x={1315} y={312} w={500} label="HomeMatch" sub="Validate and search" icon={Server} v={show(2)} />
      <div style={{ ...box(619, 290, 680), ...center, color: green, fontSize: 31, ...lift(show(2)) }}>
        search_homes
      </div>
      <Line x={625} y={357} w={670} v={show(2)} pulse={step === 2 ? p : undefined} />
      <Line x={1295} y={413} w={-670} v={show(5)} pulse={step === 5 ? p : undefined} color={sky} />
      <div style={{ ...box(619, 438, 680), ...center, color: sky, fontSize: 30, ...lift(show(5)) }}>
        Ranked homes + evidence
      </div>
      {step === 2 && (
        <div
          style={{
            ...box(105, 536, 1709, 405),
            ...panel,
            padding: "28px 37px",
            ...lift(show(2, 0.2)),
            fontFamily: mono,
            fontSize: 26,
            lineHeight: 1.45,
            whiteSpace: "pre",
          }}
        >
          {request.split(/("proxyFor":"office space")/).map((part, i) => (
            <span key={i} style={i === 1 ? { color: green, background: "#173b30" } : undefined}>
              {part}
            </span>
          ))}
        </div>
      )}
      {step === 3 && <OfficeProxy m={m} />}
      {step === 4 && (
        <div style={{ ...box(106, 549, 1707), ...lift(show(4)) }}>
          <Node x={0} y={0} w={460} icon={ShieldCheck} label="Zod" sub="Validate the input" />
          <Line x={478} y={82} w={98} pulse={p * 2} />
          <Node
            x={590}
            y={0}
            w={505}
            icon={Search}
            label="SearchService"
            sub="Resolve coverage + rules"
            active
          />
          <Line x={1110} y={82} w={96} pulse={p * 2 - 1} />
          <Node x={1226} y={0} w={473} icon={Database} label="PostgreSQL" sub="Filter, rank and page" />
          <div
            style={{
              ...box(0, 215, 1707),
              ...lift(show(4, 0.32)),
              borderTop: "2px solid #354446",
              paddingTop: 30,
            }}
          >
            <div style={{ fontSize: 36 }}>
              Zod checks each tool call against the rules we wrote for its inputs.
            </div>
            <div style={{ ...row, fontSize: 32, color: dim, marginTop: 20 }}>
              <span style={{ color: green }}>3 bedrooms ✓</span>
              <span>Whole number required</span>
              <span style={{ marginLeft: "auto", color: sky }}>3.5 bedrooms</span>
              <span>Rejected before the query runs</span>
            </div>
          </div>
        </div>
      )}
      {step === 5 && (
        <div style={{ ...box(106, 556, 1707, 363), ...panel, padding: "34px 55px" }}>
          {["structuredContent", "content", "_meta"].map((key, i) => (
            <div key={key} style={{ ...row, ...lift(show(5, i * 0.16)), height: 96, fontSize: 36 }}>
              <span style={{ width: 530, fontFamily: mono, color: sky }}>{key}</span>
              {
                [
                  "Criteria, status, homes and fit evidence",
                  "Short summary for ChatGPT",
                  "Gallery URLs and widget-only media access",
                ][i]
              }
            </div>
          ))}
        </div>
      )}
    </Frame>
  );
}

function OfficeProxy({ m }: { m: Motion }) {
  return (
    <div style={{ ...box(105, 534, 1710, 394), ...panel, padding: "32px 42px", ...lift(m.show(3)) }}>
      <div style={{ ...row, fontSize: 38, marginBottom: 25 }}>
        “We need three bedrooms. I’d love space for an office.”
      </div>
      {[
        ["Tool schema", "HomeMatch allows", 'proxyFor: "office space"', "on a bedroom rule."],
        ["ChatGPT", "Can suggest", "4+ bedrooms", "so one room could serve as an office."],
        ["HomeMatch", "Scores the", "bedroom count", "and tells the buyer an office is unverified."],
      ].map(([label, before, value, after], i) => (
        <div
          key={label}
          style={{
            ...row,
            height: 85,
            fontSize: 32,
            borderTop: "2px solid #334244",
            ...lift(m.show(3, 0.15 + i * 0.17)),
          }}
        >
          <b style={{ color: sky, width: 285 }}>{label}</b>
          <span>
            {before} <span style={{ color: green, fontFamily: i === 0 ? mono : undefined }}>{value}</span>{" "}
            {after}
          </span>
        </div>
      ))}
    </div>
  );
}

function SearchResponse({ m }: { m: Motion }) {
  const explanations = [
    ["structuredContent", "206 matches. The first home earned every preference point, so its score is 1."],
    ["content", "ChatGPT gets the coverage caveat and the page range in plain text."],
    ["_meta", "The widget looks up photos by listing ID. This home’s gallery is empty."],
  ];
  return (
    <Frame
      m={m}
      title="What search_homes returns"
      source="Local MCP response   ·   Selected fields from the first of 6 Tempe results   ·   RentCast snapshot   ·   © OpenStreetMap contributors"
    >
      <pre
        data-response
        style={{
          ...box(105, 295, 1166),
          ...panel,
          margin: 0,
          padding: "20px 28px",
          whiteSpace: "pre-wrap",
          fontFamily: mono,
          fontSize: 25,
          lineHeight: 1.28,
          letterSpacing: 0,
          ...lift(m.show(6)),
        }}
      >
        {assets.tempeResponse.split(/("(?:structuredContent|content|_meta)")/).map((part, i) => (
          <span key={i} style={{ color: i % 2 ? sky : undefined }}>
            {part}
          </span>
        ))}
      </pre>
      {explanations.map(([label, text], i) => (
        <div key={label} style={{ ...box(1314, 314 + i * 213, 498), ...lift(m.show(6, 0.12 + i * 0.19)) }}>
          <div style={{ fontSize: 33, fontFamily: mono, color: sky }}>{label}</div>
          <div style={{ fontSize: 30, lineHeight: 1.33, marginTop: 15 }}>{text}</div>
        </div>
      ))}
    </Frame>
  );
}
