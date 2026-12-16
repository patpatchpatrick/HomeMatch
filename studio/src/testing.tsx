import {
  Cable,
  CircleCheck,
  CircleHelp,
  Database,
  FlaskConical,
  MapPinOff,
  MessagesSquare,
  PanelsTopLeft,
  Search,
  SearchX,
  TriangleAlert,
} from "lucide-react";
import {
  Badge,
  Frame,
  box,
  center,
  clamp,
  dim,
  ease,
  gold,
  green,
  lift,
  panel,
  row,
  sky,
  type Motion,
} from "./design";
import { verifiedTests } from "./timeline";

const layers = [
  [FlaskConical, "Unit Tests", "Business rules & validation", "#47da96"],
  [Database, "Database Integration", "Filtering, ranking & persistence", "#41ce9e"],
  [Cable, "MCP Integration", "Tool contracts & responses", "#3fc1a9"],
  [PanelsTopLeft, "UI Components", "Rendering & interactions", "#43b5af"],
  [MessagesSquare, "End-to-End", "Conversational search flows", "#57acb9"],
] as const;

export function Testing({ m }: { m: Motion }) {
  const count = Math.round(verifiedTests * ease(m.p));
  return (
    <Frame m={m} title="Testing Strategy">
      {layers.map(([Icon, name, detail, color], i) => {
        const v = m.show(0, i * 0.178);
        const top = i === 4;
        const width = 920 - i * 184;
        const y = 744 - i * 116;
        const cy = y + (top ? 74 : 54);
        const right = 565 + width / 2 - (top ? 25 : 46);
        return (
          <div key={name} style={{ ...box(0, 0, 1920, 1080), ...lift(v, 24) }}>
            <div
              style={{
                ...box(565 - width / 2, y, width, 108),
                background: color,
                clipPath: top
                  ? "polygon(50% 0, 100% 100%, 0 100%)"
                  : `polygon(86px 0, calc(100% - 86px) 0, 100% 100%, 0 100%)`,
              }}
            />
            <Icon
              size={44}
              strokeWidth={2.1}
              style={{ position: "absolute", left: 543, top: cy - 22, color: "#0b2927" }}
            />
            <div
              style={{
                ...box(right + 16, cy, 1094 - right, 2),
                background: color + "72",
                transformOrigin: "left",
                transform: `scaleX(${v})`,
              }}
            />
            <div style={{ ...box(1105, cy - 5, 12, 12), background: color, borderRadius: 8 }} />
            <div style={{ ...box(1142, cy - (top ? 56 : 44), 685) }}>
              <div style={{ ...row, fontSize: 38, fontWeight: 640 }}>
                {name}
                {(top || i === 3) && (
                  <span
                    style={{
                      fontSize: 22,
                      background: "#253435",
                      color: "#c0d8d6",
                      padding: "6px 13px",
                      borderRadius: 12,
                      letterSpacing: 0,
                    }}
                  >
                    {top ? "Manual" : "Automated + manual"}
                  </span>
                )}
              </div>
              <div style={{ fontSize: 31, color: dim, marginTop: 6 }}>{detail}</div>
            </div>
          </div>
        );
      })}
      {m.step === 1 && (
        <div
          style={{
            ...box(105, 895, 1710, 112),
            ...center,
            ...lift(m.show(1)),
            borderTop: "2px solid #304342",
            paddingTop: 25,
          }}
        >
          <CircleCheck size={56} color={green} strokeWidth={2.3} />
          <div style={{ fontSize: 45, fontWeight: 600 }}>
            <span style={{ fontSize: 59, color: green, fontVariantNumeric: "tabular-nums" }}>{count}</span>{" "}
            automated tests passing
          </div>
        </div>
      )}
    </Frame>
  );
}

const outcomes = [
  [SearchX, "No Matches", "Suggest adjustments", sky],
  [MapPinOff, "No Coverage", "Suggest other markets", "#bc9aff"],
  [CircleHelp, "Missing Data", "Explain uncertainty", gold],
  [TriangleAlert, "System Error", "Retry guidance", "#ff928d"],
] as const;

export function ErrorHandling({ m }: { m: Motion }) {
  const move = m.step === 0 ? 0 : m.step === 1 ? ease(m.p / 0.27) : 1;
  const branch = m.step === 1 ? ease((m.p - 0.22) / 0.38) : 1;
  return (
    <Frame m={m} title="Error Handling">
      <div
        style={{
          ...box(674, 506 - 199 * move, 572, 129),
          ...panel,
          ...center,
          ...lift(m.show(0)),
          borderColor: "#397c64",
          background: "#142e29",
          fontSize: 46,
          fontWeight: 630,
        }}
      >
        <Search size={50} color={green} />
        Search Request
      </div>
      {m.step >= 1 && (
        <>
          <svg style={box(0, 436, 1920, 128)} viewBox="0 0 1920 128" fill="none" strokeWidth={4}>
            <path
              d="M960 0 V60"
              stroke="#53847d"
              pathLength={1}
              strokeDasharray="1"
              strokeDashoffset={1 - branch}
            />
            {outcomes.map(([, name, , color], i) => {
              const x = 306 + 436 * i;
              const dx = x < 960 ? 1 : -1;
              const v = m.step === 1 ? clamp((m.p - 0.32) / 0.26) : 1;
              return (
                <path
                  key={name}
                  d={`M960 60 H${x + 20 * dx} Q${x} 60 ${x} 80 V128`}
                  stroke={color}
                  strokeOpacity={0.72}
                  pathLength={1}
                  strokeDasharray="1"
                  strokeDashoffset={1 - v}
                />
              );
            })}
          </svg>
          {outcomes.map(([icon, label, detail, color], i) => (
            <div
              key={label}
              style={{
                ...box(105 + 436 * i, 564, 402, 257),
                ...panel,
                ...lift(m.show(1, 0.49 + i * 0.101), 19),
                ...center,
                flexDirection: "column",
                gap: 12,
                borderColor: color + "60",
              }}
            >
              <Badge icon={icon} size={82} color={color} />
              <div style={{ fontSize: 39, fontWeight: 650 }}>{label}</div>
              <div style={{ fontSize: 30, color: dim }}>{detail}</div>
            </div>
          ))}
        </>
      )}
      {m.step === 2 && (
        <div
          style={{
            ...box(105, 897, 1710),
            ...center,
            ...lift(m.show(2)),
            fontSize: 43,
            fontWeight: 600,
            color: green,
          }}
        >
          Never invent facts or silently relax requirements.
        </div>
      )}
    </Frame>
  );
}
