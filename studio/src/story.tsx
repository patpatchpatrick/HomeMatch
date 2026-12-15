import {
  MapPin,
  Search,
  MessagesSquare,
  ArrowRight,
  Route,
  ListFilter,
  Database,
  BedDouble,
  Trees,
  Check,
  X,
} from "lucide-react";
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
import { prompts } from "./timeline";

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
        <div style={{ ...lift(m.show(1)), fontSize: 51, marginTop: 24, letterSpacing: "-.045em" }}>
          {closing ? "Try the search in ChatGPT" : "Intelligent home discovery"}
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
      <div style={{ ...caps, ...box(0, 940, 1920), textAlign: "center", ...lift(v) }}>
        HiringCafe &nbsp; / &nbsp; Founding Product Engineer
      </div>
    </>
  );
}
export const credit =
  "HomeMatch widget capture   ·   Tempe, AZ   ·   Partial RentCast snapshot   ·   Dec 15, 2026";
const distance = "© OpenStreetMap contributors   ·   Straight-line distances";
export function Shot({
  name,
  x,
  y,
  w,
  h,
}: {
  name: "refined" | "details" | "result" | "comparison";
  x: number;
  y: number;
  w: number;
  h: number;
}) {
  return (
    <div
      style={{
        ...box(x, y, w, h),
        overflow: "hidden",
        background: "#191c20",
        borderRadius: 25,
        boxShadow: "0 28px 76px #0006,0 0 0 2px #3b4748",
      }}
    >
      <img
        style={{ display: "block", width: "100%", marginTop: name === "refined" ? (-470 * w) / 545 : 0 }}
        src={assets[name]}
      />
    </div>
  );
}
export function Demo({ m }: { m: Motion }) {
  const { step, show } = m;
  if (step === 0 || step === 5)
    return (
      <>
        <Atlas strength={0.55} />
        <div style={{ ...box(222, 287, 1476), ...lift(show(step)) }}>
          <Tag>
            <MessagesSquare size={35} /> {step ? "Behind the results" : "A search in ChatGPT"}
          </Tag>
          <div
            style={{
              marginTop: 42,
              fontSize: step ? 91 : 69,
              letterSpacing: "-.048em",
              lineHeight: 1.24,
              fontWeight: 570,
            }}
          >
            {step ? "How did those homes get to the top of the list?" : prompts[0]}
          </div>
          <div style={{ ...row, marginTop: 78, color: dim, fontSize: 35 }}>
            {step ? (
              <>
                <ArrowRight color={green} size={42} />
                Follow one request through HomeMatch
              </>
            ) : (
              <>
                <MapPin color={green} size={38} />
                Tempe, Arizona
              </>
            )}
          </div>
        </div>
      </>
    );
  const [title, stat, unit, fact, detail] = [
    [
      "Search by what matters",
      "206",
      "eligible homes",
      "3+ bedrooms · Up to $650,000",
      "A park within half a mile moves a home up the list.",
    ],
    [
      "Check the details",
      "7,745",
      "sq ft lot",
      "2612 S Juniper St",
      "The listing gives a lot size. It leaves the monthly HOA fee and pool status unknown.",
    ],
    [
      "Add a preference",
      "4",
      "bedrooms",
      "“I work remotely.”",
      "A fourth bedroom could be an office. Keep the park as the higher priority.",
    ],
    [
      "Compare the first and third homes",
      "$35,100",
      "lower price",
      "Home 1 saves money.",
      "Home 3 adds 279 sq ft and sits closer to a park. Both score 100.",
    ],
  ][step - 1];
  const compare = step === 4;
  return (
    <Frame m={m} title={title} source={credit + (step === 2 ? "" : "   ·   " + distance)}>
      <div style={{ ...lift(show(step)), ...box(109, 350, compare ? 585 : 786) }}>
        <div
          style={{ fontSize: compare ? 122 : 153, letterSpacing: "-.073em", color: green, fontWeight: 650 }}
        >
          {stat}
        </div>
        <div style={{ fontSize: 52, letterSpacing: "-.045em" }}>{unit}</div>
        <div style={{ fontSize: 39, fontWeight: 640, marginTop: 72 }}>{fact}</div>
        <div style={{ fontSize: 36, color: dim, lineHeight: 1.38, marginTop: 20 }}>{detail}</div>
      </div>
      <div style={{ ...box(0, 0, 1920), ...lift(show(step, 0.12), 54) }}>
        {step === 1 && <Shot name="result" x={1060} y={255} w={625} h={671} />}
        {step === 2 && <Shot name="details" x={1010} y={297} w={780} h={621} />}
        {step === 3 && (
          <>
            <div style={{ ...box(954, 330, 860), fontSize: 42, fontWeight: 620 }}>
              1205 W La Jolla Dr <span style={{ color: dim }}> · $439,900</span>
            </div>
            <Shot name="refined" x={954} y={419} w={854} h={490} />
          </>
        )}
        {compare && <Shot name="comparison" x={755} y={265} w={1010} h={690} />}
      </div>
    </Frame>
  );
}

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
          [Database, "More coverage", "Add licensed feeds and refresh listing status."],
          [ListFilter, "Better ranking", "Test the order against real buyer shortlists."],
          [Route, "Travel times", "Compare routes to the places people visit."],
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
