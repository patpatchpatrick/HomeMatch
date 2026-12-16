import {
  ArrowRight,
  PanelsTopLeft,
  Braces,
  Monitor,
  ListFilter,
  GitCompare,
  SquareMousePointer,
} from "lucide-react";
import { assets } from "../.generated/assets";
import { Frame, Line, Node, Tag, box, row, panel, caps, lift, dim, green, sky, type Motion } from "./design";

const source =
  "Local React widget in a test host   ·   Partial RentCast snapshot, Dec 15, 2026   ·   © OpenStreetMap contributors   ·   Straight-line distances";
export function Interaction({ m }: { m: Motion }) {
  const { step, show, p } = m;
  if (step === 0)
    return (
      <Frame
        m={m}
        title="From a tool result to a React view"
        source="widget/src/connection.ts   ·   Opening details uses returned facts. Changing a filter calls search_homes again."
      >
        {["ChatGPT", "Widget bridge", "React"].map((name, i) => (
          <div key={name}>
            <Node
              x={105 + 614 * i}
              y={330}
              w={476}
              label={name}
              icon={[Braces, Monitor, PanelsTopLeft][i]}
              sub={["Delivers the tool result", "Check data and link photos", "Render a card per home"][i]}
              v={show(0, i * 0.15)}
            />
            {i > 0 && <Line x={614 * i - 20} y={410} w={110} v={show(0, i * 0.15)} pulse={p * 2 - i + 1} />}
          </div>
        ))}
        <div style={{ ...box(105, 596, 1710), ...caps, color: green, ...lift(show(0, 0.38)) }}>
          One widget keeps the current page, filters and selected homes
        </div>
        {["Rule editor", "Home cards", "Pagination", "Comparison"].map((s, i) => (
          <Node
            key={s}
            x={105 + i * 434}
            y={682}
            w={405}
            h={151}
            color={sky}
            icon={[ListFilter, PanelsTopLeft, SquareMousePointer, GitCompare][i]}
            label={s}
            v={show(0, 0.42 + i * 0.08)}
          />
        ))}
      </Frame>
    );
  if (step === 2)
    return (
      <Frame
        m={m}
        title="Change one thing. Keep the rest."
        source="use-search-session.ts   ·   Submit complete criteria with offset 0   ·   Wait for host acknowledgement"
      >
        {[
          ["Start", "Park preferred", "$650k", "206"],
          ["Require a park", "Park ≤ 0.5 mi", "$650k", "191"],
          ["Raise only budget", "Park ≤ 0.5 mi", "$700k", "204"],
        ].map(([action, park, price, total], i) => (
          <div
            key={action}
            style={{
              ...box(106, 300 + 146 * i, 1708, 124),
              ...panel,
              ...row,
              padding: "0 37px",
              fontSize: 35,
              ...lift(show(2, i * 0.18)),
            }}
          >
            <b style={{ width: 408 }}>{action}</b>
            <span style={{ width: 365, color: i ? green : dim }}>{park}</span>
            <span style={{ width: 288, color: i === 2 ? green : dim }}>{price}</span>
            <ArrowRight />
            <span style={{ marginLeft: "auto" }}>{total} matches</span>
          </div>
        ))}
        <div style={{ ...box(110, 797, 1698), ...row, fontSize: 30, ...lift(show(2, 0.52)) }}>
          <Tag>search_homes</Tag>
          <ArrowRight />
          Render new page
          <ArrowRight />
          <span style={{ color: green }}>Send order, IDs and selection to ChatGPT</span>
        </div>
      </Frame>
    );
  const compare = step === 3;
  return (
    <Frame
      m={m}
      title={compare ? "Same fit. Different trade-offs." : "Show why a home matched"}
      source={source}
    >
      <div style={{ ...box(105, 341, 720), ...lift(show(step)) }}>
        <Tag>{compare ? "compare_homes" : "Home 1 · 1205 W La Jolla Dr"}</Tag>
        <div style={{ fontSize: 51, fontWeight: 620, lineHeight: 1.23, marginTop: 43 }}>
          {compare ? "Home 1 saves $35,100." : "Both preferences met."}
        </div>
        <div style={{ fontSize: 36, color: dim, lineHeight: 1.45, marginTop: 22 }}>
          {compare
            ? "Home 3 adds 279 sq ft and sits closer to a mapped park."
            : "The card already has the facts. Opening the breakdown or details needs no extra request."}
        </div>
        <div
          style={{ fontSize: 31, color: green, lineHeight: 1.45, marginTop: 48, ...lift(show(step, 0.38)) }}
        >
          {compare ? "Two stable IDs + the full revised search" : "A fourth bedroom is a possible office."}
        </div>
      </div>
      <div
        style={{
          ...box(935, compare ? 282 : 338, 822, compare ? 657 : 479),
          ...panel,
          overflow: "hidden",
          ...lift(show(step, 0.14)),
        }}
      >
        <img
          src={compare ? assets.comparison : assets.result}
          style={{ width: "100%", display: "block", transform: compare ? "none" : "translateY(-700px)" }}
        />
      </div>
    </Frame>
  );
}
