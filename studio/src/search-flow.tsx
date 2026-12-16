import { excerpts } from "../.generated/assets";
import { Code } from "./walkthrough";
import { ListFilter, ArrowRight, Image, ListOrdered } from "lucide-react";
import {
  Frame,
  Line,
  Node,
  mono,
  Tag,
  box,
  row,
  panel,
  caps,
  lift,
  dim,
  green,
  sky,
  type Motion,
} from "./design";

export function Registry({ m }: { m: Motion }) {
  if (m.step === 2) return <RuleScore m={m} />;
  const aliases = m.step === 1;
  const examples = aliases
    ? [
        ["maxPrice · 650000", "price ≤ $650,000"],
        ["minBedrooms · 3", "bedrooms ≥ 3"],
        ["hasPool · true", "pool = true"],
      ]
    : [
        ["Bedrooms", "A whole number"],
        ["Pool", "Yes or no"],
        ["Park", "A maximum distance in miles"],
      ];
  const width = aliases ? 974 : 1134;
  return (
    <Frame
      m={m}
      title={aliases ? "Named filters become required rules" : "What can a buyer search for?"}
      source={
        aliases
          ? "src/search/normalize.ts   ·   expandedRules translates named filters. Explicit rules can also carry a preference priority."
          : "Selected declarations   ·   Editor defaults like 3 bedrooms only apply when the buyer requests them."
      }
    >
      <Code
        block={aliases ? excerpts.aliases : excerpts.registry}
        focus={aliases ? [1, 3, 11] : [0, 2, 7]}
        size={aliases ? 25 : 31}
        w={width}
        y={302}
        v={m.show(m.step)}
      />
      <div style={{ ...box(165 + width, 325, 1650 - width) }}>
        <div style={{ ...caps, color: sky, ...lift(m.show(m.step)) }}>
          {aliases ? "Example inputs" : "Shared by the tool and widget"}
        </div>
        {examples.map(([label, meaning], i) => (
          <div key={label} style={{ marginTop: 39, ...lift(m.show(m.step, 0.12 + i * 0.13)) }}>
            <div style={{ fontFamily: aliases ? mono : undefined, fontSize: 36, fontWeight: 620 }}>
              {label}
            </div>
            <div style={{ ...row, fontSize: 32, color: dim, marginTop: 9 }}>
              <ArrowRight size={31} color={green} />
              {meaning}
            </div>
          </div>
        ))}
        <div
          style={{
            borderTop: "2px solid #354446",
            paddingTop: 25,
            marginTop: 35,
            color: green,
            fontSize: 29,
            ...lift(m.show(m.step, 0.5)),
          }}
        >
          {aliases
            ? "gte ≥    ·    lte ≤    ·    eq ="
            : "Each field limits which values and comparisons are valid."}
        </div>
      </div>
    </Frame>
  );
}

function RuleScore({ m }: { m: Motion }) {
  const rows = [
    ["price ≤ $650,000", "Required", "$486,000", "Pass"],
    ["bedrooms ≥ 3", "Required", "3 beds", "Pass"],
    ["park ≤ 0.5 mi", "High", "0.14 mi", "3 of 3 points"],
    ["bedrooms ≥ 4", "Medium", "3 beds", "0 of 2 points"],
  ];
  return (
    <Frame
      m={m}
      title="Requirements filter. Preferences score."
      source="src/search/query-builder.ts   ·   Tempe, AZ   ·   RentCast snapshot   ·   Straight-line distance   ·   © OpenStreetMap contributors"
    >
      <div style={{ ...box(105, 315, 1710), ...lift(m.show(2)) }}>
        <div style={{ ...row, fontSize: 40, marginBottom: 49 }}>
          <b>2612 S Juniper St</b>
          <span style={{ marginLeft: "auto", fontSize: 30, color: dim }}>
            Preference weights &nbsp; · &nbsp; Low 1 &nbsp; · &nbsp; Medium 2 &nbsp; · &nbsp; High 3
          </span>
        </div>
        {[["Rule", "Priority", "Stored value", "Result"], ...rows].map(
          ([rule, priority, value, result], i) => (
            <div
              key={rule}
              style={{
                display: "grid",
                gridTemplateColumns: "34% 21% 24% 21%",
                alignItems: "center",
                height: i ? 87 : 59,
                borderBottom: "2px solid #304042",
                fontSize: 36,
                ...(i ? {} : caps),
                ...lift(m.show(2, i * 0.095)),
              }}
            >
              <span style={{ fontFamily: i ? mono : undefined }}>{rule}</span>
              <span style={{ color: i ? (priority === "Required" ? sky : green) : dim }}>{priority}</span>
              <span>{value}</span>
              <span>{result}</span>
            </div>
          ),
        )}
        <div style={{ ...row, marginTop: 44, fontSize: 40, ...lift(m.show(2, 0.55)) }}>
          Both requirements met
          <span style={{ marginLeft: "auto" }}>3 of 5 points</span>
          <ArrowRight size={44} color={dim} />
          <b style={{ color: green }}>60 / 100 preference fit</b>
        </div>
      </div>
    </Frame>
  );
}

export function Scoring({ m }: { m: Motion }) {
  const { step, show } = m;
  if (step === 7)
    return (
      <Frame
        m={m}
        title="What does a 60 mean?"
        source="EPA higher preference   ·   (area index − 1) / 19   ·   Without preferences the ranking score is null."
      >
        <div style={{ ...box(105, 304, 1710), ...row, fontSize: 36, ...lift(show(7)) }}>
          <Tag>Low × 1</Tag> <Tag>Medium × 2</Tag> <Tag>High × 3</Tag>
          <span style={{ marginLeft: "auto", color: dim }}>Juniper St · Tempe</span>
        </div>
        <div style={{ ...box(105, 459, 1710), ...row, gap: 18 }}>
          {Array.from({ length: 5 }, (_, i) => (
            <div
              key={i}
              style={{
                width: 327,
                height: 116,
                ...panel,
                background: i < 3 ? "#184838" : "#1b2429",
                borderColor: i < 3 ? green : "#425153",
                ...lift(show(7, i * 0.085)),
              }}
            />
          ))}
        </div>
        <div style={{ ...box(110, 604, 1710), ...row, fontSize: 34, ...lift(show(7, 0.2)) }}>
          <span style={{ width: 1010, color: green }}>Park within 0.5 mi · 3 earned</span>Fourth bedroom · 0
          of 2
        </div>
        <div style={{ ...box(110, 737, 1710), ...row, fontSize: 62, ...lift(show(7, 0.45)) }}>
          <b>
            3 / 5 = <span style={{ color: green }}>60 / 100</span>
          </b>
          <span style={{ marginLeft: 80, color: dim, fontSize: 33 }}>
            Unknowns earn zero and stay labeled unknown.
          </span>
        </div>
      </Frame>
    );
  return (
    <Frame
      m={m}
      title="Rank the whole set before taking a page"
      source="src/search/query-builder.ts   ·   Positive fit by default for price sorts with preferences   ·   Show all restores every eligible home"
    >
      <div style={{ ...box(105, 312, 1700), ...caps, ...lift(show(8)) }}>
        Tempe · 206 eligible homes · Best match
      </div>
      {["Score + ties", "LIMIT / OFFSET", "Page details"].map((label, i) => (
        <div key={label}>
          <Node
            x={106 + i * 616}
            y={419}
            w={475}
            h={196}
            label={label}
            sub={["Full eligible set", "6 homes by default", "Facts and gallery URLs"][i]}
            icon={[ListOrdered, ListFilter, Image][i]}
            v={show(8, i * 0.18)}
          />
          {i > 0 && <Line x={i * 616 - 22} y={517} w={110} v={show(8, i * 0.16)} pulse={m.p * 2 - i + 1} />}
        </div>
      ))}
      <div style={{ ...box(105, 743, 1710), ...row, fontSize: 33, ...lift(show(8, 0.45)) }}>
        {["Higher fit", "Lower confirmed miss weight", "Property ID", "Listing ID"].map((s, i) => (
          <div key={s} style={{ ...row }}>
            {i > 0 && <ArrowRight color={dim} />}
            <span style={{ color: i === 0 ? green : sky }}>{s}</span>
          </div>
        ))}
      </div>
    </Frame>
  );
}
