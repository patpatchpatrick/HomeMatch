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
  purpose,
  columns,
  v,
  color = sky,
}: {
  x: number;
  y: number;
  name: string;
  purpose: string;
  columns: string[];
  v: number;
  color?: string;
}) {
  return (
    <div style={{ ...box(x, y, 485), ...panel, ...lift(v), padding: "22px 28px" }}>
      <div style={{ fontFamily: mono, fontSize: 34, fontWeight: 680, color }}>{name}</div>
      <div style={{ fontSize: 26, margin: "7px 0 13px" }}>{purpose}</div>
      {columns.map((column) => (
        <div key={column} style={{ fontFamily: mono, fontSize: 25, lineHeight: 1.42, color: dim }}>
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
      source={
        step === 2
          ? "2612 S Juniper St, Tempe   ·   Straight-line distance   ·   © OpenStreetMap contributors   ·   Selected columns"
          : "Selected columns   ·   src/db/schema/index.ts   ·   Sale and rental schema, sale-only search"
      }
    >
      <Table
        x={717}
        y={306}
        name="properties"
        purpose="The physical home"
        color={green}
        v={show(0)}
        columns={["id  ·  address_line_1", "point  ·  bedrooms", "square_footage", "features  JSONB"]}
      />
      <Table
        x={105}
        y={306}
        name="property_sources"
        purpose="Links a provider’s ID to a home"
        v={show(1)}
        columns={["property_id", "provider", "external_id"]}
      />
      <Table
        x={1330}
        y={306}
        name="listings"
        purpose="An offer with a price and status"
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
          <path d="M1570 548 V642" strokeDasharray="9 8" />
        </svg>
        <div style={{ ...box(1590, 570, 225), fontSize: 25, color: sky }}>Optional listing</div>
        <Table
          x={1330}
          y={642}
          name="property_images"
          purpose="Photos linked to the home"
          v={1}
          columns={["property_id", "listing_id  ·  nullable", "image_type  ·  license"]}
        />
      </div>
      <Table
        x={105}
        y={642}
        name="amenities"
        purpose="Mapped parks, cafés and shops"
        color={gold}
        v={show(2)}
        columns={["provider  ·  external_id", "category  ·  point", "last_synced_at"]}
      />
      <Line x={605} y={748} w={100} color={gold} v={show(2, 0.14)} pulse={step === 2 ? p : undefined} />
      <div style={{ ...box(718, 648, 499), ...lift(show(2, 0.18)) }}>
        <div style={{ ...caps, color: gold }}>Before anyone searches</div>
        <div style={{ fontSize: 34, marginTop: 20 }}>Meyer Park · 0.14 mi away</div>
        <div style={{ fontSize: 26, color: dim, marginTop: 10 }}>PostGIS measures the distance.</div>
        <div style={{ color: green, fontSize: 29, marginTop: 20, fontFamily: mono }}>
          ↑ properties.features
        </div>
        <div style={{ fontSize: 26, color: dim, marginTop: 10 }}>Search reuses the saved distance.</div>
      </div>
    </Frame>
  );
}

function Refresh({ m }: { m: Motion }) {
  const v = m.show(3, 0.45);
  return (
    <Frame
      m={m}
      title="A new price, the same home"
      source="Synthetic repeat import   ·   4 records updated, 0 added   ·   tests/integration/database.test.ts"
    >
      <Node
        x={104}
        y={342}
        w={495}
        icon={RefreshCw}
        label="Same source ID"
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
      <div style={{ ...box(105, 600, 1710), ...caps, color: sky, ...lift(v) }}>
        Import tracking in PostgreSQL
      </div>
      {[
        ["market_coverage", "What can we search?", "Home count and last sync per city"],
        ["ingestion_runs", "Did the import succeed?", "Rows added, updated or skipped"],
        ["provider_api_usage", "Are we within budget?", "Call attempts per provider and period"],
      ].map(([name, question, detail], i) => (
        <div
          key={name}
          style={{
            ...box(105 + 577 * i, 663, 550, 208),
            borderTop: "2px solid #344446",
            ...lift(m.show(3, 0.48 + i * 0.1)),
            paddingTop: 30,
          }}
        >
          <div style={{ fontFamily: mono, fontSize: 31, color: sky }}>{name}</div>
          <div style={{ fontSize: 33, fontWeight: 620, marginTop: 20 }}>{question}</div>
          <div style={{ fontSize: 27, color: dim, marginTop: 12 }}>{detail}</div>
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
