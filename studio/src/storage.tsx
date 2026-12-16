import { ArrowRight, CircleCheck, CircleX, Database, RefreshCw } from "lucide-react";
import {
  Frame,
  Line,
  Node,
  Tag,
  box,
  row,
  center,
  panel,
  caps,
  lift,
  mono,
  dim,
  green,
  gold,
  sky,
  type Motion,
} from "./design";
import { WhyPostgres } from "./architecture";

function Table({
  x,
  y,
  name,
  columns,
  v,
  color = sky,
}: {
  x: number;
  y: number;
  name: string;
  columns: string[];
  v: number;
  color?: string;
}) {
  return (
    <div style={{ ...box(x, y, 485), ...panel, ...lift(v), padding: "25px 30px", fontFamily: mono }}>
      <div style={{ fontSize: 34, fontWeight: 680, color, marginBottom: 14 }}>{name}</div>
      {columns.map((column) => (
        <div key={column} style={{ fontSize: 26, lineHeight: 1.58, color: dim }}>
          {column}
        </div>
      ))}
    </div>
  );
}

export function Storage({ m }: { m: Motion }) {
  const { step, show, p } = m;
  if (step === 4) return <WhyPostgres m={m} />;
  if (step === 3) return <Refresh m={m} />;
  return (
    <Frame
      m={m}
      title="One home can have several offers"
      source="Selected columns   ·   src/db/schema/index.ts   ·   Sale and rental schema, sale-only search"
    >
      <Table
        x={717}
        y={306}
        name="properties"
        color={green}
        v={show(0)}
        columns={["id  ·  address_line_1", "point  ·  bedrooms", "square_footage", "features  JSONB"]}
      />
      <Table
        x={105}
        y={306}
        name="property_sources"
        v={show(1)}
        columns={["property_id", "provider", "external_id"]}
      />
      <Table
        x={1330}
        y={306}
        name="listings"
        v={show(0, 0.27)}
        columns={["id  ·  property_id", "provider  ·  status", "listing_type  ·  price"]}
      />
      {[-1, 1].map((side) => (
        <div key={side} style={{ opacity: show(side === 1 ? 0 : 1, 0.28) }}>
          <Line x={side === 1 ? 1210 : 709} y={418} w={side * 109} v={show(side === 1 ? 0 : 1, 0.28)} />
          <div style={{ ...box(side === 1 ? 1210 : 600, 361, 110), ...center, fontSize: 26, color: green }}>
            {side === 1 ? "1 → N" : "N ← 1"}
          </div>
        </div>
      ))}
      <div style={{ ...lift(show(1, 0.35)) }}>
        <svg width={1920} height={950} style={box(0, 0, 1920)} fill="none" stroke={sky} strokeWidth={3}>
          <path d="M1202 534 H1280 V729 H1330" />
          <path d="M1570 533 V642" strokeDasharray="9 8" />
        </svg>
        <div style={{ ...box(1590, 570, 225), fontSize: 25, color: sky }}>Optional listing</div>
        <Table
          x={1330}
          y={642}
          name="property_images"
          v={1}
          columns={["property_id", "listing_id  ·  nullable", "image_type  ·  license"]}
        />
      </div>
      <Table
        x={105}
        y={642}
        name="amenities"
        color={gold}
        v={show(2)}
        columns={["provider  ·  external_id", "category  ·  point", "last_synced_at"]}
      />
      <Line x={605} y={748} w={100} color={gold} v={show(2, 0.14)} pulse={step === 2 ? p : undefined} />
      <div style={{ ...box(718, 648, 499), ...lift(show(2, 0.18)) }}>
        <div style={{ ...caps, color: gold }}>Offline enrichment</div>
        <div style={{ fontSize: 34, lineHeight: 1.45, marginTop: 16 }}>OSM distances + EPA index</div>
        <div style={{ color: green, fontSize: 29, marginTop: 13, fontFamily: mono }}>
          ↑ properties.features
        </div>
        <div style={{ fontSize: 24, color: dim, marginTop: 16 }}>Derived facts · No amenity foreign key</div>
      </div>
    </Frame>
  );
}

function Refresh({ m }: { m: Motion }) {
  const v = m.show(3, 0.45);
  return (
    <Frame
      m={m}
      title="What happens on a repeat import?"
      source="Synthetic database test   ·   Same provider and external IDs   ·   One transaction per page"
    >
      <Node
        x={104}
        y={342}
        w={495}
        icon={RefreshCw}
        label="Same source"
        sub="provider + external_id"
        v={m.show(3)}
      />
      <Line x={612} y={425} w={116} v={m.show(3, 0.1)} pulse={m.p * 2} />
      <Node
        x={742}
        y={342}
        w={444}
        icon={Database}
        label="Same home"
        sub="Reuse property_id"
        v={m.show(3, 0.15)}
      />
      <Line x={1199} y={425} w={114} v={m.show(3, 0.25)} pulse={m.p * 2 - 1} />
      <div style={{ ...box(1327, 342, 487, 164), ...panel, ...lift(m.show(3, 0.25)), padding: 30 }}>
        <div style={{ ...caps, color: green }}>Same listing</div>
        <div style={{ ...row, marginTop: 18, fontSize: 38 }}>
          <span style={{ color: dim, textDecoration: v > 0.5 ? "line-through" : "none" }}>$600,000</span>
          <ArrowRight />
          <b style={{ ...lift(v), color: green }}>$605,000</b>
        </div>
      </div>
      <div style={{ ...box(105, 634, 1710), ...caps, color: sky, ...lift(v) }}>What the importer tracks</div>
      {["market_coverage", "ingestion_runs", "provider_api_usage"].map((name, i) => (
        <div
          key={name}
          style={{
            ...box(105 + 577 * i, 704, 550, 158),
            borderTop: "2px solid #344446",
            ...lift(m.show(3, 0.48 + i * 0.1)),
            paddingTop: 30,
          }}
        >
          <div style={{ fontFamily: mono, fontSize: 32 }}>{name}</div>
          <div style={{ fontSize: 28, color: dim, marginTop: 15 }}>
            {["Snapshot count and time", "Progress and errors", "Requests per budget period"][i]}
          </div>
        </div>
      ))}
    </Frame>
  );
}

export function Boundary({ m }: { m: Motion }) {
  return (
    <Frame
      m={m}
      title="Does one dollar change the answer?"
      source="Synthetic Scottsdale fixture   ·   Real PostgreSQL and PostGIS   ·   tests/integration/database.test.ts"
    >
      <div style={{ ...box(106, 324, 1708), ...row, fontSize: 43, ...lift(m.show(0)) }}>
        <Tag>Test home</Tag> $605,000 · 3 bedrooms{" "}
        <span style={{ color: dim, marginLeft: "auto" }}>Required · 3+ bedrooms</span>
      </div>
      {["$605,000", "$604,999"].map((amount, i) => (
        <div
          key={amount}
          style={{ ...box(106 + i * 877, 465, 830, 316), ...panel, ...lift(m.show(i, 0.15)), padding: 44 }}
        >
          <div style={{ ...caps }}>Price ceiling</div>
          <div style={{ fontSize: 76, fontWeight: 650, margin: "14px 0 27px" }}>{amount}</div>
          <div style={{ ...row, fontSize: 38, color: i ? gold : green }}>
            {i ? <CircleX size={44} /> : <CircleCheck size={44} />}
            {i ? "Excluded · $1 over" : "Included · exactly at the cap"}
          </div>
        </div>
      ))}
      <div style={{ ...box(106, 856, 1708), ...lift(m.show(1, 0.32)), ...row, color: dim, fontSize: 30 }}>
        Other checks &nbsp; · &nbsp; Missing facts &nbsp; · &nbsp; Ranking and pages &nbsp; · &nbsp; Request
        limits &nbsp; · &nbsp; MCP over HTTP
      </div>
    </Frame>
  );
}
