import { MapPin, Search, ShieldCheck, ListFilter, Database, BedDouble, Trees, Check, X } from "lucide-react";
import { Scoring } from "./search-flow";
import { assets } from "../.generated/assets";
import {
  Atlas,
  Frame,
  Tag,
  Badge,
  type Motion,
  green,
  sky,
  gold,
  dim,
  white,
  box,
  row,
  center,
  panel,
  caps,
  lift,
  pop,
  lerp,
} from "./design";

export function Cover({ m, closing = false }: { m: Motion; closing?: boolean }) {
  const v = m.show(closing ? 1 : 0);
  return (
    <>
      <Atlas p={v} />
      {[
        [324, 340],
        [1580, 801],
      ].map(([x, y], i) => (
        <div
          key={i}
          style={{
            ...box(x - 85, y - 85, 170, 170),
            ...center,
            opacity: v,
            transform: `scale(${pop(v)})`,
            background: "#38de9112",
            borderRadius: "50%",
            border: "2px solid #5ceaa63d",
            boxShadow: "0 0 0 45px #38de9109",
          }}
        >
          <div
            style={{
              ...center,
              width: 88,
              height: 88,
              background: "#154333",
              color: green,
              borderRadius: "50%",
              border: "2px solid #42d99099",
            }}
          >
            <MapPin size={50} />
          </div>
        </div>
      ))}
      <div style={{ ...box(450, closing ? 295 : 372, 1020), ...lift(v), textAlign: "center" }}>
        <img src={assets.logo} style={{ width: 946, transform: `scale(${0.94 + pop(v) * 0.06})` }} />
        <div
          style={{
            ...lift(m.show(closing ? 1 : 0, 0.25)),
            fontSize: closing ? 51 : 46,
            marginTop: 24,
            letterSpacing: "-.045em",
          }}
        >
          {closing ? "Try the search in ChatGPT" : "Conversational home search in ChatGPT"}
        </div>
      </div>
      {closing && (
        <div
          style={{
            ...box(400, 690, 1120),
            ...lift(m.show(1, 0.3)),
            fontSize: 34,
            lineHeight: 1.95,
            textAlign: "center",
          }}
        >
          <span style={{ color: green }}>MCP · </span>homematch.scapegoatsports.com/mcp
          <br />
          <span style={{ color: green }}>Code · </span>github.com/patpatchpatrick/HomeMatch
        </div>
      )}
      <div style={{ ...caps, ...box(0, 940, 1920), textAlign: "center", ...lift(v) }}>Hiring.Cafe</div>
    </>
  );
}
const distance = "© OpenStreetMap contributors   ·   Straight-line distances";
const homes = [
  { street: "233 E Cairo Dr", price: 495000, beds: 4, park: 0.8 },
  { street: "4045 S Taylor Dr", price: 675000, beds: 4, park: 0.21 },
  { street: "2612 S Juniper St", price: 486000, beds: 3, park: 0.14 },
  { street: "1205 W La Jolla Dr", price: 439900, beds: 4, park: 0.35 },
].map((home) => ({ ...home, points: Number(home.park <= 0.5) * 3 + Number(home.beds >= 4) * 2 }));
const eligible = homes.filter((h) => h.price <= 650000 && h.beds >= 3);
const ranked = [...eligible].sort((a, b) => b.points - a.points);
export function Ranking({ m }: { m: Motion }) {
  const { show, step } = m;
  if (step >= 7) return <Scoring m={m} />;
  const filtered = show(3),
    sorted = show(5);
  return (
    <Frame
      m={m}
      title="Which homes rise to the top?"
      source={"Four indexed Tempe examples   ·   RentCast   ·   " + distance}
    >
      <div style={{ ...box(105, 298, 1710), ...row, ...lift(show(0)), fontSize: 42 }}>
        <Search size={42} color={green} />
        “3+ beds up to $650k. A nearby park matters more than a fourth bedroom.”
      </div>
      {["Must have", "Preferred"].map((label, i) => (
        <div
          key={label}
          style={{ ...box(104 + i * 874, 405, 834, 155), ...panel, ...lift(show(1 + i)), padding: 28 }}
        >
          <div style={{ ...caps, color: i ? green : sky }}>{label}</div>
          <div style={{ ...row, fontSize: 33, marginTop: 18 }}>
            {i ? (
              <>
                <Trees color={green} />
                Park ≤ 0.5 mi <b style={{ color: green }}>+3</b> &nbsp; <BedDouble color={green} />
                4+ beds <b style={{ color: green }}>+2</b>
              </>
            ) : (
              <>
                <MapPin color={sky} />
                Tempe &nbsp; · &nbsp; Up to $650k &nbsp; · &nbsp; 3+ beds
              </>
            )}
          </div>
        </div>
      ))}
      {homes.map((home, i) => {
        const { street, price, beds, park, points } = home;
        const excluded = eligible.indexOf(home) < 0,
          best = ranked[0] === home,
          highlight = best && step === 6;
        const slot = excluded ? i : lerp(sorted, eligible.indexOf(home), ranked.indexOf(home));
        const x = lerp(filtered, 104 + i * 435, 104 + slot * 581),
          w = lerp(filtered, 402, 544);
        const status = excluded ? "#ff9689" : points === 5 ? green : white;
        return (
          <div
            key={street}
            style={{
              ...box(x, 624, w, 278),
              ...panel,
              ...lift(show(2, i * 0.08)),
              opacity: show(2, i * 0.08) * (excluded ? 1 - filtered : 1),
              transform: `translateY(${excluded ? filtered * 80 : best ? -Math.sin(sorted * Math.PI) * 49 : Math.sin(sorted * Math.PI) * 23}px)`,
              zIndex: best ? 2 : 1,
              padding: 29,
              borderColor: highlight ? green : excluded ? "#b96265" : "#354547",
              background: highlight ? "#123729" : "#182125",
              boxShadow: highlight ? "0 0 55px #42d99020" : "0 10px 28px #0003",
            }}
          >
            <div style={{ fontSize: 33, fontWeight: 630 }}>{street}</div>
            <div style={{ fontSize: 35, color: excluded ? status : dim, marginTop: 14 }}>
              {price.toLocaleString("en-US", {
                style: "currency",
                currency: "USD",
                maximumFractionDigits: 0,
              })}
            </div>
            <div style={{ ...row, fontSize: 27, color: dim, marginTop: 15, gap: 12 }}>
              <BedDouble />
              {beds} beds &nbsp; <Trees />
              {park.toFixed(2)} mi
            </div>
            <div
              style={{ ...row, ...lift(excluded ? 1 : show(4)), fontSize: 29, marginTop: 24, color: status }}
            >
              {excluded ? (
                <>
                  <X />
                  Over budget
                </>
              ) : (
                <>
                  <b>{points} / 5 pts</b>{" "}
                  <div style={{ height: 9, background: "#425051", flex: 1, borderRadius: 6 }}>
                    <div
                      style={{
                        height: 9,
                        borderRadius: 6,
                        width: points * 20 * show(4) + "%",
                        background: green,
                      }}
                    />
                  </div>{" "}
                  {points * 20}/100
                </>
              )}
            </div>
            {highlight && (
              <div style={{ ...box(38, -54, 455), ...lift(show(6)), ...row, color: green, fontSize: 28 }}>
                <Check />
                Park + fourth bedroom
              </div>
            )}
          </div>
        );
      })}
    </Frame>
  );
}
export function Closing({ m }: { m: Motion }) {
  if (m.step === 1) return <Cover m={m} closing />;
  return (
    <Frame
      m={m}
      title="Where I’d take HomeMatch next"
      source="Proposed improvements   ·   Current coverage is partial in Arizona and simulated in Austin."
    >
      {(
        [
          [Database, "More coverage", "License new feeds. Reconcile duplicates and stale offers."],
          [ListFilter, "Better ranking", "Test the order against real buyer shortlists."],
          [ShieldCheck, "Search reliability", "Test timeouts and let buyers retry with their filters intact."],
        ] as const
      ).map(([Icon, title, sub], i) => (
        <div
          key={title}
          style={{
            ...box(105 + i * 581, 355, 546, 484),
            ...panel,
            padding: 53,
            ...lift(m.show(0, i * 0.18)),
          }}
        >
          <Badge icon={Icon} size={103} color={[green, sky, gold][i]} />
          <div style={{ fontSize: 48, fontWeight: 640, letterSpacing: "-.05em", marginTop: 72 }}>{title}</div>
          <div style={{ fontSize: 33, color: dim, lineHeight: 1.4, marginTop: 22 }}>{sub}</div>
        </div>
      ))}
    </Frame>
  );
}
