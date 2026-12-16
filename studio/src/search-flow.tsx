import { ListFilter, ShieldCheck, Database, ArrowRight, BedDouble, Image, ListOrdered } from "lucide-react";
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
  return (
    <Frame
      m={m}
      title="One field, two different jobs"
      source="src/search/fields.ts   ·   src/search/normalize.ts   ·   src/search/field-expressions.ts"
    >
      <div style={{ ...box(105, 313, 672, 584), ...panel, padding: 43, ...lift(show(0)) }}>
        <div style={{ ...caps, color: sky }}>Buyer request</div>
        <div style={{ fontSize: 48, lineHeight: 1.24, margin: "20px 0 30px" }}>
          “I need three bedrooms. I’d love a fourth for an office.”
        </div>
        <div style={{ ...caps, paddingTop: 26, borderTop: "2px solid #354446" }}>Field registry</div>
        <div style={{ ...row, fontSize: 43, margin: "17px 0" }}>
          <Badge icon={BedDouble} />
          Bedrooms
        </div>
        <div style={{ fontSize: 29, lineHeight: 1.55, color: dim }}>
          Whole numbers
          <br />
          At least · At most · Exactly
        </div>
      </div>
      {step === 2 ? (
        <>
          <Line x={792} y={605} w={152} v={show(2)} pulse={p} />
          {["Required", "Preferred · Medium priority"].map((name, i) => (
            <div
              key={name}
              style={{
                ...box(964, 313 + i * 322, 844, 263),
                ...panel,
                padding: 37,
                ...lift(show(2, i * 0.3)),
              }}
            >
              <div style={{ ...caps, color: i ? green : sky }}>{name}</div>
              <div style={{ ...row, fontSize: 43, fontWeight: 620, marginTop: 25 }}>
                {i ? "4+ bedrooms" : "3+ bedrooms"}
                <ArrowRight color={dim} size={42} />
                {i ? "Earn 2 points" : "Qualify"}
              </div>
              <div style={{ fontSize: 29, color: dim, marginTop: 22 }}>
                {i
                  ? "An extra bedroom could serve as an office."
                  : "Exclude homes with fewer than three or no count."}
              </div>
            </div>
          ))}
        </>
      ) : (
        <>
          {[
            ["ChatGPT tool", "Reject invalid counts like 3.5 bedrooms."],
            ["React editor", "Offer the same comparisons in the widget."],
            ["Database query", "Check the bedroom count saved on the home."],
          ].map(([label, sub], i) => (
            <div key={label}>
              <Line
                x={792}
                y={396 + i * 204}
                w={152}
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
        </>
      )}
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
