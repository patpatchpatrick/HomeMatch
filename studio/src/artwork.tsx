import { useCurrentFrame } from "remotion";
import { Approach } from "./approach";
import { Testing, ErrorHandling } from "./testing";
import { Cover, Ranking, Closing } from "./story";
import { Architecture } from "./architecture";
import { Engineering } from "./walkthrough";
import { Ingestion, Integration } from "./technical";
import { type, motion, Typeface, clamp } from "./design";
import { WIDTH, HEIGHT, cues, indexAt, exportFrame } from "./timeline";
import { Storage } from "./storage";
import { Registry } from "./search-flow";
import { Interaction } from "./interaction";
const views = [
  Cover,
  Approach,
  Architecture,
  Ingestion,
  Storage,
  Registry,
  Ranking,
  Integration,
  Interaction,
  Testing,
  ErrorHandling,
  Closing,
  Engineering,
];

export function Artwork({ frame }: { frame: number }) {
  const index = indexAt(frame);
  const cue = cues[index],
    Scene = views[cue.scene];
  // Hold the previous artwork under the opening transitions. Each frame is
  // deterministic, so Replay and a direct jump land on the same picture.
  const transition = (Scene === Approach && cue.step < 4) || (Scene === Architecture && cue.step === 0);
  const fade = transition ? 6 : 0;
  const elapsed = frame - cue.start;
  const m = motion(cue.scene, cue.step, Math.max(0, elapsed - fade), cue.frame - cue.start - fade);
  const outgoing = transition ? clamp(1 - elapsed / fade) : 0;
  const incoming = transition ? clamp((elapsed - fade) / fade) : 1;
  const previous = cues[index - 1];
  const Previous = previous && views[previous.scene];
  return (
    <div
      data-frame={frame}
      style={{
        ...type,
        width: WIDTH,
        height: HEIGHT,
        background: "#0b1415",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {outgoing > 0 && (
        <div
          style={{
            position: "absolute",
            inset: 0,
            opacity: outgoing,
            transform: `translateY(-${(1 - outgoing) * 18}px)`,
          }}
        >
          <Previous m={motion(previous.scene, previous.step, 1, 1)} />
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, opacity: incoming }}>
        <Scene m={m} />
      </div>
    </div>
  );
}
export function Live() {
  return <Artwork frame={useCurrentFrame()} />;
}
export function Fixed() {
  return (
    <>
      <Typeface />
      <Artwork frame={exportFrame(useCurrentFrame())} />
    </>
  );
}
