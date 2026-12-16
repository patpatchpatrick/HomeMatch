import {
  Bath,
  BedDouble,
  CalendarDays,
  CircleDollarSign,
  Footprints,
  Globe,
  House,
  LandPlot,
  Layers,
  ListChecks,
  MapPin,
  MapPinned,
  MessagesSquare,
  Receipt,
  Scan,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  Trees,
  Waves,
  Zap,
  type LucideIcon,
} from "lucide-react";
import {
  Badge,
  Frame,
  Line,
  box,
  caps,
  center,
  clamp,
  dim,
  ease,
  green,
  lift,
  panel,
  row,
  sky,
  white,
  type Motion,
} from "./design";

const criteria = [
  [CircleDollarSign, "Price"],
  [BedDouble, "Bedrooms"],
  [Bath, "Bathrooms"],
  [Waves, "Swimming pool"],
  [Footprints, "Walkability"],
  [Trees, "Parks"],
  [ShoppingBasket, "Grocery stores"],
  [LandPlot, "Lot size"],
  [Scan, "Square footage"],
  [House, "Property type"],
  [Receipt, "HOA fees"],
  [CalendarDays, "Year built"],
] as const;

function Chip({ icon: Icon, label, v }: { icon: LucideIcon; label: string; v: number }) {
  return (
    <div
      style={{
        ...row,
        background: "#162525",
        border: "2px solid #304846",
        borderRadius: 52,
        padding: "18px 27px",
        fontSize: 31,
        gap: 15,
        whiteSpace: "nowrap",
        opacity: v,
        transform: `translateY(${(1 - v) * 22}px) scale(${0.93 + v * 0.07})`,
      }}
    >
      <Icon size={34} color={green} strokeWidth={1.8} />
      {label}
    </div>
  );
}

const reveal = (p: number, start: number, duration = 0.19) => ease(clamp((p - start) / duration));

function Research({ p }: { p: number }) {
  const question = "How do people actually search for homes?";
  const typed = clamp((p - 0.09) / 0.43);
  return (
    <>
      <div
        style={{
          ...box(242, 320, 1436, 139),
          ...panel,
          ...row,
          ...lift(reveal(p, 0)),
          borderRadius: 80,
          background: "#162223",
          borderColor: "#3d8064",
          boxShadow: "0 18px 55px #0003",
          padding: "0 55px",
          gap: 32,
          fontSize: 52,
        }}
      >
        <Search size={55} color={green} strokeWidth={2} />
        <span data-question>{question.slice(0, Math.floor(typed * question.length))}</span>
        <span
          style={{ width: 4, height: 55, background: green, marginLeft: -26, opacity: typed < 1 ? 1 : 0 }}
        />
      </div>
      <div style={{ ...box(105, 510, 1710), ...center, gap: 105 }}>
        {(
          [
            [Globe, "Google"],
            [House, "Zillow"],
            [MessagesSquare, "ChatGPT"],
          ] as const
        ).map(([Icon, name], i) => (
          <div
            key={name}
            style={{
              ...row,
              gap: 15,
              fontSize: 35,
              fontWeight: 620,
              ...lift(reveal(p, 0.48 + i * 0.045, 0.14)),
            }}
          >
            <Icon size={39} color={sky} />
            {name}
          </div>
        ))}
      </div>
      {[0, 1, 2].map((r) => (
        <div key={r} style={{ ...box(105, 615 + r * 100, 1710), ...center, gap: 22 }}>
          {criteria.slice(r * 4, r * 4 + 4).map(([icon, label], i) => (
            <Chip key={label} icon={icon} label={label} v={reveal(p, 0.63 + (r * 4 + i) * 0.022, 0.125)} />
          ))}
        </div>
      ))}
    </>
  );
}

const wishes = [
  ["I work ", "remotely", BedDouble, "Extra bedroom", Scan, "Living area"],
  ["I have a ", "large dog", LandPlot, "Lot size", Trees, "Nearby parks"],
  ["I like ", "walking everywhere", Footprints, "EPA walkability", MapPinned, "Nearby amenities"],
] as const;
function Intent({ p }: { p: number }) {
  return (
    <>
      <div style={{ ...box(105, 310, 740), ...caps, ...lift(reveal(p, 0)) }}>What the buyer says</div>
      <div style={{ ...box(972, 310, 840), ...caps, ...lift(reveal(p, 0.08)), color: green }}>
        Possible criteria to confirm
      </div>
      {wishes.map(([intro, words, first, label, second, other], i) => {
        const y = 383 + i * 188,
          start = i * 0.255;
        const arrow = reveal(p, start + 0.14, 0.23);
        return (
          <div key={words}>
            <div
              style={{
                ...box(105, y, 650, 128),
                ...panel,
                ...row,
                borderRadius: "34px 34px 34px 7px",
                paddingLeft: 40,
                fontSize: 41,
                ...lift(reveal(p, start)),
              }}
            >
              <span>
                “{intro}
                <span style={{ color: green, fontWeight: 630 }}>{words}</span>”
              </span>
            </div>
            <Line x={784} y={y + 64} w={150} v={arrow} pulse={arrow} />
            <div style={{ ...box(972, y, 846, 128), ...row }}>
              <Chip icon={first} label={label} v={reveal(p, start + 0.22)} />
              <Chip icon={second} label={other} v={reveal(p, start + 0.28)} />
            </div>
          </div>
        );
      })}
    </>
  );
}

const groups = [
  {
    name: "Must have",
    color: sky,
    items: [
      [MapPin, "Tempe, AZ"],
      [CircleDollarSign, "Up to $650,000"],
      [BedDouble, "3+ bedrooms"],
    ],
    why: "Determines eligibility",
  },
  {
    name: "Preferences",
    color: green,
    items: [
      [Trees, "Nearby park"],
      [BedDouble, "4+ bedrooms"],
    ],
    why: "Determines ranking",
  },
] as const;
function Requirements({ p }: { p: number }) {
  return (
    <>
      <div
        style={{
          ...box(105, 300, 1710),
          ...panel,
          padding: "29px 45px",
          fontSize: 43,
          lineHeight: 1.43,
          ...lift(reveal(p, 0)),
        }}
      >
        Find me a home in <b style={{ color: p > 0.13 ? sky : white }}>Tempe</b> with{" "}
        <b style={{ color: p > 0.13 ? sky : white }}>at least 3 bedrooms</b>,{" "}
        <b style={{ color: p > 0.13 ? sky : white }}>up to $650K</b>.<br />
        I'd love a <b style={{ color: p > 0.22 ? green : white }}>nearby park</b> and an{" "}
        <b style={{ color: p > 0.22 ? green : white }}>extra bedroom for my office</b>.
      </div>
      {groups.map(({ name, color, items, why }, i) => {
        const x = 105 + i * 873,
          start = 0.22 + i * 0.18;
        const link = reveal(p, start, 0.2);
        return (
          <div key={name}>
            <div
              style={{
                ...box(x + 416, 483, 4, 76),
                background: color,
                transformOrigin: "top",
                transform: `scaleY(${link})`,
                opacity: link * 0.7,
              }}
            />
            <div
              style={{
                ...box(x + 409, 480 + link * 72, 18, 18),
                borderRadius: "50%",
                background: color,
                opacity: Math.sin(Math.PI * link),
                boxShadow: `0 0 20px ${color}`,
              }}
            />
            <div
              style={{
                ...box(x, 559, 837, 370),
                ...panel,
                borderColor: color + "66",
                padding: "30px 42px",
                ...lift(reveal(p, start + 0.08)),
              }}
            >
              <div style={{ ...caps, color, fontSize: 26, marginBottom: 19 }}>{name}</div>
              {items.map(([Icon, label], j) => (
                <div
                  key={label}
                  style={{
                    ...row,
                    ...lift(reveal(p, start + 0.16 + j * 0.09), -29),
                    height: 60,
                    fontSize: 38,
                  }}
                >
                  <Icon size={35} color={color} />
                  {label}
                </div>
              ))}
              <div
                style={{
                  ...box(42, 285, 750),
                  borderTop: "2px solid #344747",
                  paddingTop: 19,
                  fontSize: 31,
                  color,
                  ...lift(reveal(p, 0.77 + i * 0.04)),
                }}
              >
                {why}
              </div>
            </div>
          </div>
        );
      })}
    </>
  );
}

const decisions = [
  [Layers, "Extensible", "Support new data sources and search criteria", "Providers & Ingestion"],
  [SlidersHorizontal, "Flexible", "Separate requirements from preferences", "Search Registry"],
  [ListChecks, "Explainable", "Show why each home matches", "Preference Ranking"],
  [Zap, "Efficient", "Search indexed data without repeated listing API calls", "PostgreSQL & PostGIS"],
] as const;
function Decisions({ p, mapping }: { p: number; mapping: boolean }) {
  return (
    <>
      {decisions.map(([icon, title, need, part], i) => {
        const v = mapping ? reveal(p, 0.05 + i * 0.165, 0.43) : 0;
        const accent = i === 0 || i === 3 ? sky : green;
        return (
          <div
            key={title}
            style={{
              ...box(105 + (i % 2) * 873, 318 + Math.floor(i / 2) * 306, 837, 270),
              ...panel,
              ...lift(mapping ? 1 : reveal(p, i * 0.2, 0.35)),
              padding: "35px 39px",
              borderColor: v > 0.5 ? accent + "66" : "#303d40",
            }}
          >
            <div style={{ ...row, fontSize: 46, fontWeight: 630 }}>
              <Badge icon={icon} size={78} color={accent} />
              {title}
            </div>
            <div
              style={{
                ...box(40, 144, 756),
                fontSize: 34,
                color: dim,
                lineHeight: 1.28,
                opacity: clamp(1 - v * 2),
                transform: `translateY(${-24 * v}px)`,
              }}
            >
              {need}
            </div>
            <div
              style={{
                ...box(40, 148, 756),
                ...row,
                fontSize: 41,
                fontWeight: 610,
                color: accent,
                ...lift(clamp(v * 2 - 1), 18),
              }}
            >
              <Line x={0} y={25} w={83} color={accent} v={v} />
              <span style={{ marginLeft: 110 }}>{part}</span>
            </div>
          </div>
        );
      })}
    </>
  );
}

const titles = [
  "How I approached the problem",
  "How do we turn lifestyle preferences into searchable data?",
  "Not every preference is a requirement",
  "From product needs to engineering decisions",
] as const;

export function Approach({ m }: { m: Motion }) {
  const { step, p } = m;
  const sources = [
    "Exploratory research   ·   Search tools and product examples",
    "Lifestyle preferences can inform measurable search criteria.",
  ];
  return (
    <Frame m={m} title={titles[Math.min(step, 3)]} source={sources[step]}>
      {step === 0 && <Research p={p} />}
      {step === 1 && <Intent p={p} />}
      {step === 2 && <Requirements p={p} />}
      {step >= 3 && <Decisions p={p} mapping={step === 4} />}
    </Frame>
  );
}
