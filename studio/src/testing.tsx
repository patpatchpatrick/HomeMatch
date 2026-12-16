import { FlaskConical, Database, MessagesSquare, CircleAlert, FileQuestion, ServerCrash } from "lucide-react";
import { Badge, Frame, box, row, panel, lift, caps, sky, dim, green, type Motion } from "./design";

const tests = [
  [FlaskConical, "Unit tests", "Repeat a preference", "It earns points only once."],
  [
    Database,
    "PostGIS tests",
    "Tighten the café radius",
    "A home qualifies at 0.1 miles and drops out at 0.01 miles.",
  ],
  [MessagesSquare, "MCP over HTTP", "Call the tools as a client", "Check inputs, returned facts and errors."],
] as const;
const errors = [
  [
    CircleAlert,
    "Invalid input",
    "3.5 bedrooms",
    "Return a tool error before search. Correct the value or ask the buyer.",
  ],
  [
    FileQuestion,
    "Unknown feature",
    "A fenced yard",
    "Explain what we can’t verify. Lot size alone can’t confirm a fence.",
  ],
  [
    ServerCrash,
    "Database failure",
    "Index unavailable",
    "Return a retry message and a reference for troubleshooting.",
  ],
] as const;
export function Testing({ m }: { m: Motion }) {
  const failure = m.step === 1;
  return (
    <Frame
      m={m}
      title={failure ? "What happens when a search goes wrong?" : "How I test the search"}
      source={
        failure
          ? "src/search/schema.ts   ·   src/search/outcomes.ts   ·   src/mcp/tool-response.ts"
          : "tests/criteria.test.ts   ·   tests/integration/database.test.ts   ·   Isolated test data"
      }
    >
      {(failure ? errors : tests).map(([icon, title, action, outcome], i) => (
        <div
          key={title}
          style={{
            ...box(105 + i * 578, 332, 554, 445),
            ...panel,
            padding: 36,
            ...lift(m.show(m.step, i * 0.18)),
          }}
        >
          <div style={{ ...row, fontSize: 36, fontWeight: 650 }}>
            <Badge icon={icon} size={66} color={failure ? sky : green} />
            {title}
          </div>
          <div style={{ fontSize: 38, lineHeight: 1.18, marginTop: 48 }}>{action}</div>
          <div
            style={{
              ...box(36, 249, 478),
              paddingTop: 22,
              borderTop: "2px solid #38484b",
              fontSize: 31,
              lineHeight: 1.3,
              color: dim,
            }}
          >
            {outcome}
          </div>
        </div>
      ))}
      <div style={{ ...box(105, 844, 1710), ...row, fontSize: 33, ...lift(m.show(m.step, 0.54)) }}>
        <span style={{ ...caps, color: sky }}>{failure ? "Recovery" : "Next tests"}</span>
        {failure
          ? "Keep errors distinct from a successful search with zero matches."
          : "Check each new field’s limits and missing values. Rehearse ambiguous prompts in ChatGPT."}
      </div>
    </Frame>
  );
}
