import { excerpts } from "../.generated/assets";
import { Code } from "./walkthrough";
import { ArrowRight, Trees, BedDouble } from "lucide-react";
import { Frame, mono, Badge, box, row, panel, caps, lift, dim, green, sky, type Motion } from "./design";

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
        ["Bedrooms", "At least, at most or exactly"],
        ["Pool", "Equals yes or no"],
        ["Park", "Within a distance in miles"],
      ];
  const width = aliases ? 974 : 1134;
  return (
    <Frame
      m={m}
      title={aliases ? "Each shortcut picks one comparison" : "What can a buyer search for?"}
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
            ? "gte = at least   ·   lte = at most   ·   eq = exactly"
            : "For example, the bedroom count can be ≥ 3, ≤ 4 or exactly 3."}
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
            “A nearby park matters more than a fourth bedroom.”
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
  if (m.step === 7) return <JuniperFit m={m} />;
  const steps = [
    ["Filter", "206 Tempe homes meet the budget and bedroom minimum."],
    ["Score", "Add park and bedroom points. Divide by the 5 possible points."],
    ["Sort", "Highest fit first. Break ties by weighted misses, then IDs."],
    ["Take a page", "Return the first 6 homes. Load photos for this page only."],
  ];
  return (
    <Frame
      m={m}
      title="PostgreSQL scores and sorts before paging"
      source="Simplified Tempe example   ·   TypeScript builds the SQL for each request in src/search/query-builder.ts. PostgreSQL runs it."
    >
      <Code block={excerpts.page} focus={[9, 10, 14, 15]} size={25} w={1125} y={304} v={m.show(8)} />
      {steps.map(([title, text], i) => (
        <div key={title} style={{ ...box(1280, 313 + i * 155, 535), ...lift(m.show(8, 0.1 + i * 0.16)) }}>
          <div style={{ ...row, fontWeight: 640, fontSize: 36 }}>
            <span style={{ ...caps, color: sky }}>0{i + 1}</span>
            {title}
          </div>
          <div style={{ marginTop: 10, fontSize: 30, lineHeight: 1.3, color: dim }}>{text}</div>
        </div>
      ))}
    </Frame>
  );
}

function JuniperFit({ m }: { m: Motion }) {
  const preferences = [
    {
      icon: Trees,
      title: "Park within half a mile",
      priority: "High",
      possible: 3,
      earned: 3,
      evidence: "Meyer Park is 0.14 miles away.",
    },
    {
      icon: BedDouble,
      title: "A fourth bedroom",
      priority: "Medium",
      possible: 2,
      earned: 0,
      evidence: "The home has three bedrooms.",
    },
  ];
  return (
    <Frame
      m={m}
      title="Why Juniper Street scores 60/100"
      source="2612 S Juniper St, Tempe   ·   RentCast snapshot   ·   Straight-line distance   ·   © OpenStreetMap contributors"
    >
      <div style={{ ...box(105, 298, 1710), ...lift(m.show(7)) }}>
        <div style={{ fontSize: 43 }}>“A nearby park matters more to me than a fourth bedroom.”</div>
        <div style={{ fontSize: 32, color: dim, marginTop: 16 }}>
          At $486,000 with 3 bedrooms, this home qualifies. Only the buyer’s two preferences earn points.
        </div>
      </div>
      {preferences.map(({ icon, title, priority, possible, earned, evidence }, i) => (
        <div
          key={title}
          style={{
            ...box(105 + i * 875, 446, 835, 290),
            ...panel,
            padding: "31px 38px",
            ...lift(m.show(7, 0.1 + i * 0.21)),
          }}
        >
          <div style={{ ...row, fontSize: 39, fontWeight: 630 }}>
            <Badge icon={icon} size={57} color={i ? sky : green} />
            {title}
          </div>
          <div style={{ fontSize: 30, color: dim, marginTop: 18 }}>
            {priority} priority · Worth {possible} points
          </div>
          <div
            style={{ ...row, borderTop: "2px solid #354446", marginTop: 25, paddingTop: 26, fontSize: 30 }}
          >
            <span>{evidence}</span>
            <b style={{ marginLeft: "auto", color: earned ? green : dim, fontSize: 35 }}>{earned} earned</b>
          </div>
        </div>
      ))}
      <div style={{ ...box(105, 782, 1710), ...row, ...lift(m.show(7, 0.52)), fontSize: 46 }}>
        <b>3 of 5 possible points</b>
        <span style={{ marginLeft: "auto" }}>3 ÷ 5 × 100</span>
        <ArrowRight size={48} color={dim} />
        <b style={{ color: green }}>60/100 preference fit</b>
      </div>
      <div style={{ ...box(105, 875, 1710), ...lift(m.show(7, 0.62)), fontSize: 32, color: dim }}>
        Both facts are known. The home misses the fourth bedroom preference.
      </div>
    </Frame>
  );
}
