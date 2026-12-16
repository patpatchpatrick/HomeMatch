import { type CSSProperties as Style, type ReactNode, useId } from "react";
import { interpolate, spring } from "remotion";
import { type LucideIcon } from "lucide-react";
import { assets } from "../.generated/assets";
import { FPS, scenes } from "./timeline";

export const green = "#42d990",
  white = "#f3f7f6",
  dim = "#adbbbd",
  sky = "#89bdfa",
  gold = "#ffcc89";
export const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
export const box = (left: number, top: number, width: number, height?: number): Style => ({
  position: "absolute",
  left,
  top,
  width,
  height,
});
export const row: Style = { display: "flex", alignItems: "center", gap: 20 };
export const center: Style = { ...row, justifyContent: "center" };
export const panel: Style = { background: "#172024", border: "2px solid #303d40", borderRadius: 30 };
export const type: Style = {
  fontFamily: "StudioInter, sans-serif",
  fontWeight: 500,
  color: white,
  lineHeight: 1.2,
  letterSpacing: "-.025em",
};
export const caps: Style = {
  fontWeight: 660,
  fontSize: 23,
  letterSpacing: 3,
  textTransform: "uppercase",
  color: dim,
};
export const num = (n: number) => String(n).padStart(2, "0");
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const lift = (v: number, dist = 32): Style => ({
  opacity: clamp(v),
  transform: `translateY(${(1 - v) * dist}px)`,
});
export type Motion = {
  scene: number;
  step: number;
  p: number;
  show: (step: number, delay?: number) => number;
};
export function motion(scene: number, step: number, elapsed: number, length: number): Motion {
  const p = clamp(elapsed / length);
  return {
    scene,
    step,
    p,
    show: (i, delay = 0) => (step > i ? 1 : step < i ? 0 : ease((p - delay) / (1 - delay))),
  };
}
export const pop = (p: number) =>
  p >= 1 ? 1 : spring({ fps: FPS, frame: clamp(p) * 27, config: { stiffness: 170, damping: 18 } });
export const lerp = (v: number, a: number, b: number) => interpolate(clamp(v), [0, 1], [a, b]);
export function Typeface() {
  return (
    <style>{`@font-face {font-family:StudioInter; src:url(${assets.font}) format('woff2'); font-weight:100 900; font-display:block;} * {box-sizing:border-box}`}</style>
  );
}

// Original schematic street plan. All streets and ornaments are vector paths.
export function Atlas({ strength = 1, p = 1 }: { strength?: number; p?: number }) {
  const uid = useId().replace(/:/g, "");
  const grid = uid + "street",
    mask = uid + "shade",
    light = uid + "halo";
  return (
    <svg
      width="1920"
      height="1080"
      style={{ ...box(0, 0, 1920, 1080), opacity: strength }}
      viewBox="0 0 1920 1080"
      aria-hidden
    >
      <defs>
        <pattern id={grid} width="348" height="262" patternUnits="userSpaceOnUse">
          <path fill="#122625" stroke="#24403b" strokeWidth="3" d="M0 0h348v262H0z" />
          <path
            d="M0 60H175V0M240 0v262M0 202h348M80 60v142M0 126h240M294 0v125h54M171 126v76M31 201v61M130 201v61M240 66h54M240 166h108"
            stroke="#26423d"
            strokeWidth="2"
            fill="none"
          />
          <path d="M5 6h82v45H5zM87 67h47v50H87zM249 74h36v82h-36zM138 209h94v45h-94z" fill="#19322b" />
          <path
            d="M7 82h65m14 64h77M61 230h60m180-43h45M222 6v106M322 3v112"
            stroke="#1b3431"
            strokeWidth="9"
          />
        </pattern>
        <radialGradient id={mask}>
          <stop offset="0" stopColor="#091214" />
          <stop offset=".42" stopColor="#091214" stopOpacity=".98" />
          <stop offset="1" stopColor="#091214" stopOpacity=".32" />
        </radialGradient>
        <radialGradient id={light}>
          <stop stopColor="#2dda8d" stopOpacity=".16" />
          <stop offset="1" stopColor="#2dda8d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <g transform={`translate(${(p - 1) * 36} 0) rotate(-24 960 540)`}>
        <rect x="-400" y="-550" width="2800" height="2300" fill={`url(#${grid})`} />
        <path
          d="M-80-340 L420 390Q460 450 410 520L-35 1200 M-100 960L800 960Q866 960 920 888L1650 -90M1770 -220V1160"
          fill="none"
          stroke="#395850"
          strokeWidth="11"
        />
        <path
          d="M1110 -520C1820 120 820 370 1380 775S1490 1190 1470 1570"
          fill="none"
          stroke="#204045"
          strokeWidth="88"
        />
        <path
          d="M1110 -520C1820 120 820 370 1380 775S1490 1190 1470 1570"
          fill="none"
          stroke="#122b38"
          strokeWidth="78"
        />
        <path
          d="M-280 160H632Q704 160 760 214L1112 552Q1170 612 1240 612H2260M-100 760H956L1230 960H2280"
          stroke="#355951"
          strokeWidth="7"
          fill="none"
        />
      </g>
      <rect width="1920" height="1080" fill={`url(#${mask})`} />
      <ellipse cx="720" cy="510" rx="710" ry="570" fill={`url(#${light})`} />
    </svg>
  );
}
export function Frame({
  m,
  title,
  children,
  source,
}: {
  m: Motion;
  title: string;
  children: ReactNode;
  source?: string;
}) {
  return (
    <>
      <div
        style={{
          ...box(0, 0, 1920, 1080),
          background: "radial-gradient(ellipse at 90% 0%, #122524, transparent 60%),#0d1216",
        }}
      />
      <div
        style={{
          ...box(0, 0, 1920, 1080),
          backgroundImage: "radial-gradient(#a6f3d319 1.3px,transparent 1.5px)",
          backgroundSize: "32px 32px",
          maskImage: "linear-gradient(to right, transparent 10%, black)",
        }}
      />
      <div style={{ ...box(100, 59, 1718), ...row, justifyContent: "space-between" }}>
        <img src={assets.logo} style={{ width: 246 }} />
        {scenes[m.scene].layer && (
          <div style={{ ...row, gap: 18 }}>
            {["Import", "Storage", "Search", "MCP", "Widget"].map((label, index) => {
              const active = label === scenes[m.scene].layer;
              return (
                <span
                  key={label}
                  style={{
                    fontSize: 25,
                    color: active ? green : dim,
                    opacity: active ? 1 : 0.65,
                    borderBottom: active ? "3px solid currentColor" : "3px solid transparent",
                    padding: "9px 13px",
                  }}
                >
                  {label}
                </span>
              );
            })}
          </div>
        )}
        <div style={{ ...caps, ...row }}>
          <span style={{ color: green }}>{num(m.scene)}</span>
          <span style={{ width: 45, height: 2, background: "#425353" }} />
          {scenes[m.scene].title}
        </div>
      </div>
      <div
        style={{
          ...box(102, 166, 1730),
          fontSize: title.length > 50 ? 61 : 74,
          fontWeight: 640,
          letterSpacing: "-.055em",
        }}
      >
        {title}
      </div>
      {children}
      {source && (
        <div style={{ ...box(104, 978, 1720), color: dim, fontSize: 25, lineHeight: 1.25 }}>{source}</div>
      )}
    </>
  );
}
export function Badge({
  icon: Icon,
  color = green,
  size = 68,
}: {
  icon: LucideIcon;
  color?: string;
  size?: number;
}) {
  return (
    <div
      style={{
        ...center,
        width: size,
        height: size,
        borderRadius: size * 0.26,
        background: color + "18",
        color,
        flexShrink: 0,
      }}
    >
      <Icon size={size * 0.55} strokeWidth={1.8} />
    </div>
  );
}
export function ModuleLabel({ name, color }: { name: string; color: string }) {
  return (
    <div style={{ ...caps, position: "absolute", left: 24, top: 15, fontSize: 18, letterSpacing: 2, color }}>
      {name}
    </div>
  );
}

export function Node({
  x,
  y,
  w,
  h = 164,
  moduleLabel,
  icon,
  label,
  sub,
  color = green,
  v = 1,
  active = false,
}: {
  x: number;
  y: number;
  w: number;
  h?: number;
  moduleLabel?: string;
  icon: LucideIcon;
  label: string;
  sub?: string;
  color?: string;
  v?: number;
  active?: boolean;
}) {
  return (
    <div
      style={{
        ...box(x, y, w, h),
        ...panel,
        ...row,
        ...lift(v),
        padding: moduleLabel ? "32px 26px 0" : "0 26px",
        gap: 17,
        borderColor: active ? color : "#354447",
        background: active ? "#142b25" : "#172024",
      }}
    >
      {moduleLabel && <ModuleLabel name={moduleLabel} color={color} />}
      <Badge icon={icon} color={color} size={62} />
      <div>
        <b style={{ fontSize: 32, letterSpacing: "-.04em", fontWeight: 620 }}>{label}</b>
        {sub && <div style={{ fontSize: 23, color: dim, marginTop: 10 }}>{sub}</div>}
      </div>
    </div>
  );
}
export function Line({
  x,
  y,
  w,
  v = 1,
  color = green,
  pulse,
}: {
  x: number;
  y: number;
  w: number;
  v?: number;
  color?: string;
  pulse?: number;
}) {
  const length = Math.abs(w);
  return (
    <svg
      width={length}
      height="44"
      style={{
        ...box(w < 0 ? x + w : x, y - 22, length),
        overflow: "visible",
        opacity: v,
        transform: w < 0 ? "rotate(180deg)" : "",
      }}
    >
      <path
        d={`M0 22 H${length - 5}`}
        pathLength="1"
        fill="none"
        strokeWidth="4"
        stroke={color}
        strokeDasharray="1"
        strokeDashoffset={1 - v}
        opacity=".66"
      />
      <path
        d={`M${length - 18} 11 l13 11 -13 11`}
        opacity={v > 0.8 ? 1 : 0}
        stroke={color}
        strokeWidth={4}
        strokeLinecap="round"
        fill="none"
      />
      {pulse !== undefined && pulse > 0 && pulse < 1 && (
        <circle
          cx={pulse * length}
          cy={22}
          r="10"
          fill={white}
          style={{ filter: `drop-shadow(0 0 10px ${color})` }}
        />
      )}
    </svg>
  );
}
export function Tag({ children, color = green }: { children: ReactNode; color?: string }) {
  return (
    <span
      style={{
        ...row,
        display: "inline-flex",
        gap: 12,
        padding: "13px 21px",
        borderRadius: 16,
        color,
        background: color + "15",
        fontSize: 27,
        fontWeight: 570,
        letterSpacing: "-.02em",
      }}
    >
      {children}
    </span>
  );
}
