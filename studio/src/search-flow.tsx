import {
  ListFilter,
  ShieldCheck,
  Database,
  ArrowRight,
  Trees,
  BedDouble,
  Image,
  ListOrdered,
} from "lucide-react";
import {
  Frame,
  Line,
  Node,
  Badge,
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
  const { step, show, p } = m;
  if (step === 2)
    return (
      <Frame
        m={m}
        title="One field, two different jobs"
        source="src/search/normalize.ts   ·   Repeating the same target never earns extra points."
      >
        <Node x={105} y={500} w={450} icon={BedDouble} label="Bedrooms" sub="Whole number" active />
        {["Required", "Preferred"].map((name, i) => (
          <div
            key={name}
            style={{
              ...box(680, 313 + i * 322, 1128, 263),
              ...panel,
              padding: 43,
              ...lift(show(2, i * 0.3)),
            }}
          >
            <div style={{ ...caps, color: i ? green : sky }}>{name}</div>
            <div style={{ ...row, fontSize: 53, fontWeight: 620, marginTop: 18 }}>
              {i ? "4+ bedrooms" : "3+ bedrooms"}
              <ArrowRight color={dim} size={48} />
              {i ? "Earn 2 points" : "Decide eligibility"}
            </div>
            <div style={{ fontSize: 30, color: dim, marginTop: 15 }}>
              {i ? "Possible office space · Unverified" : "A missing bedroom count fails this requirement."}
            </div>
          </div>
        ))}
        <Line x={568} y={581} w={98} v={show(2)} pulse={p} />
      </Frame>
    );
  return (
    <Frame
      m={m}
      title="What does “near a park” mean?"
      source="src/search/fields.ts   ·   An editor default becomes a search rule only when requested."
    >
      <div style={{ ...box(105, 319, 624, 564), ...panel, padding: 43, ...lift(show(0)) }}>
        <div style={{ ...row, fontSize: 50, marginBottom: 27 }}>
          <Badge icon={Trees} />
          park
        </div>
        {[
          ["Label", "Park"],
          ["Kind", "Distance"],
          ["Unit", "Miles"],
          ["Operator", "lte  ·  at most"],
          ["Editor default", "0.5 mi"],
        ].map(([key, value]) => (
          <div
            key={key}
            style={{
              ...row,
              justifyContent: "space-between",
              fontSize: 31,
              height: 73,
              borderTop: "1px solid #3a4848",
            }}
          >
            <span style={{ color: dim }}>{key}</span>
            {value}
          </div>
        ))}
      </div>
      {[
        ["Zod tool schema", "Validate the field, miles and priority"],
        ["React rule editor", "Show the same choices in the widget"],
        ["Server SQL mapping", "features → nearby → park → miles"],
      ].map(([label, sub], i) => (
        <div key={label}>
          <Line
            x={748}
            y={396 + i * 204}
            w={194}
            v={show(1, i * 0.17)}
            pulse={step === 1 ? p * 2 - i * 0.45 : undefined}
            color={i === 2 ? sky : green}
          />
          <Node
            x={964}
            y={315 + i * 204}
            w={844}
            h={164}
            icon={[ShieldCheck, ListFilter, Database][i]}
            label={label}
            sub={sub}
            color={i === 2 ? sky : green}
            v={show(1, i * 0.2)}
          />
        </div>
      ))}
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
