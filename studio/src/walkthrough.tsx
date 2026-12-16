import { CodeXml, ArrowRight, Check, LockKeyhole } from "lucide-react";
import { excerpts } from "../.generated/assets";
import {
  Frame,
  type Motion,
  green,
  sky,
  gold,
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

type Block = (typeof excerpts)[keyof typeof excerpts];
export function Code({
  block,
  x = 105,
  y = 310,
  w = 1710,
  focus = [],
  size = 31,
  v = 1,
}: {
  block: Block;
  x?: number;
  y?: number;
  w?: number;
  focus?: number[];
  size?: number;
  v?: number;
}) {
  const height = Math.min(62, Math.floor(479 / block.lines.length));
  const fontSize = Math.min(
    size,
    Math.floor((w - 150) / Math.max(...block.lines.map((l) => l.text.length)) / 0.62),
  );
  return (
    <div
      style={{
        ...box(x, y, w),
        ...panel,
        overflow: "hidden",
        ...lift(v),
        fontFamily: mono,
        letterSpacing: "normal",
        paddingBottom: 21,
      }}
    >
      <div
        style={{
          ...row,
          background: "#223035",
          height: 79,
          paddingLeft: 32,
          marginBottom: 19,
          fontSize: 28,
          color: sky,
        }}
      >
        <CodeXml size={33} />
        {block.path}
      </div>
      {block.lines.map(({ number, text }, i) => {
        const active = focus.includes(i);
        const gap = i > 0 && number > block.lines[i - 1].number + 1;
        return (
          <div
            key={number}
            style={{
              ...row,
              height,
              fontSize,
              whiteSpace: "pre",
              color: active ? white : "#cdd8d9",
              borderLeft: "6px solid " + (active ? green : "transparent"),
              background: active ? "#1d3931" : "",
              borderTop: gap ? "2px dashed #46575b" : undefined,
            }}
          >
            <span
              style={{ width: 79, textAlign: "right", marginRight: 9, color: active ? green : "#95a6aa" }}
            >
              {number}
            </span>
            <span>
              {text.split(/("[^"]*")/g).map((part, j) => (
                <span key={j} style={{ color: j % 2 ? sky : undefined }}>
                  {part}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

export function ProviderFields({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="Two feeds, one bedroom count"
      source="Selected adapter lines   ·   RentCast in Arizona   ·   Repliers simulated listings in Austin"
    >
      {[excerpts.rentcast, excerpts.repliers].map((block, i) => (
        <Code
          key={block.path}
          block={block}
          x={104 + i * 874}
          y={354}
          w={839}
          focus={[0]}
          v={m.show(m.step, i * 0.2)}
        />
      ))}
      <div style={{ ...box(106, 740, 1700), ...center, ...lift(m.show(m.step, 0.35)), fontSize: 46 }}>
        <span style={{ color: green, fontFamily: mono }}>home.bedrooms</span>
        <ArrowRight size={45} /> A count or an unknown value
      </div>
    </Frame>
  );
}

export function Budget({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="How we limit listing API calls"
      source="Concurrent database test   ·   No live requests   ·   src/ingestion/budget.ts"
    >
      <div style={{ ...box(106, 324, 1700), ...lift(m.show(m.step)), fontSize: 44 }}>
        Ten import attempts compete for two remaining calls.
      </div>
      {Array.from({ length: 10 }, (_, i) => {
        const allowed = i < 2,
          Icon = allowed ? Check : LockKeyhole;
        return (
          <div
            key={i}
            style={{
              ...box(106 + i * 173, 467, 149, 140),
              ...panel,
              ...center,
              ...lift(m.show(m.step, i * 0.052)),
              color: allowed ? green : dim,
              background: allowed ? "#153a2c" : "#192226",
              borderColor: allowed ? green : "#344247",
            }}
          >
            <Icon size={52} />
          </div>
        );
      })}
      <div style={{ ...box(106, 652, 1700), ...row, ...lift(m.show(m.step, 0.35)), fontSize: 38 }}>
        <span style={{ color: green, width: 325 }}>2 allowed</span>
        <span style={{ color: dim }}>8 stopped before a network call</span>
      </div>
      <div style={{ ...box(106, 805, 1700), ...lift(m.show(m.step, 0.46)), fontSize: 36 }}>
        A retry counts as another attempt. Searching saved homes uses zero calls.
      </div>
    </Frame>
  );
}

function FixtureTest({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="Which homes should the search return?"
      source="Synthetic Scottsdale listings   ·   Imported into a disposable PostGIS database   ·   tests/integration/database.test.ts"
    >
      <div style={{ ...box(105, 302, 1690), ...row, ...lift(m.show(m.step)), fontSize: 41 }}>
        Scottsdale <span style={{ color: green }}>·</span> At least 3 bedrooms{" "}
        <span style={{ color: green }}>·</span> Up to $650,000
      </div>
      {[
        ["Price", "Bedrooms", "Expected", "Reason"],
        ["$605,000", "3", "Include", "Meets the minimum"],
        ["$630,000", "4", "Include", "Within budget"],
        ["$690,000", "4", "Exclude", "Over budget"],
        ["$400,000", "Unknown", "Exclude", "Bedroom count unverified"],
      ].map(([price, beds, outcome, reason], i) => (
        <div
          key={price}
          style={{
            ...box(105, 397 + i * 104, 1700, 103),
            ...row,
            ...lift(m.show(m.step, i * 0.11)),
            fontSize: 38,
            borderBottom: "2px solid #344341",
            ...(i === 0 ? caps : {}),
          }}
        >
          <span style={{ width: 320 }}>{price}</span>
          <span style={{ width: 320 }}>{beds}</span>
          <span style={{ width: 284, color: i === 0 ? dim : i < 3 ? green : gold }}>{outcome}</span>
          <span>{reason}</span>
        </div>
      ))}
    </Frame>
  );
}

export function Engineering({ m }: { m: Motion }) {
  const { step, show } = m;
  if (step === 6) return <Budget m={m} />;
  if (step === 3) return <FixtureTest m={m} />;
  if (step === 5)
    return (
      <Frame
        m={m}
        title="Why didn’t we show any homes?"
        source="SearchService outcomes   ·   Errors travel separately through MCP"
      >
        {["No eligible homes", "Outside coverage", "Unverifiable requirement", "Query failed"].map(
          (state, i) => (
            <div
              key={state}
              style={{
                ...row,
                ...box(105, 310 + i * 153, 1710, 132),
                ...lift(show(step, i * 0.1)),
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
  const slides = [
    {
      title: "What can a buyer search for?",
      block: excerpts.fields,
      focus: [2, 4, 5],
      caption:
        "The registry gives the editor and validator the same field types, units and allowed comparisons.",
      source:
        "Selected declarations   ·   Numbers here are editor defaults. The buyer chooses which filters apply.",
    },
    {
      title: "“I’d like a park within half a mile.”",
      block: excerpts.normalize,
      focus: [2, 3, 4, 5],
      caption: "Park distance ≤ 0.5 mi   ·   High priority",
      source: "expandedRules converts nearby requests to the same rules used by the search editor.",
    },
    {
      title: "Three bedrooms required, four preferred",
      block: excerpts.bedroom,
      focus: [6, 7],
      caption: "",
      source: "Unit test   ·   gte means at least. A fourth bedroom is a possible office, never a guarantee.",
    },
    null,
    {
      title: "What if the budget drops by $1?",
      block: excerpts.boundary,
      focus: [1, 4],
      caption: "$605,000 → one match                         $604,999 → no matches",
      source: "Database test   ·   Same synthetic Scottsdale homes   ·   Same three-bedroom minimum.",
    },
  ];
  const slide = slides[step]!;
  return (
    <Frame m={m} title={slide.title} source={slide.source}>
      <Code block={slide.block} focus={slide.focus} v={show(step)} y={step === 4 ? 356 : 300} />
      {slide.caption && (
        <div
          style={{
            ...box(108, step === 4 ? 837 : 886, 1700),
            ...lift(show(step, 0.24)),
            fontSize: step === 0 ? 32 : 41,
            color: step === 0 ? dim : green,
            whiteSpace: "pre",
          }}
        >
          {slide.caption}
        </div>
      )}
    </Frame>
  );
}
