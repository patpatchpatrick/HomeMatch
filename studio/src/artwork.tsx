import { useCurrentFrame } from "remotion";
import { Cover, Ranking, Closing } from "./story";
import { Architecture } from "./architecture";
import { Engineering } from "./walkthrough";
import { Ingestion, Integration } from "./technical";
import { type, motion, Typeface } from "./design";
import { WIDTH, HEIGHT, cues, indexAt, exportFrame } from "./timeline";
const views = [Cover, Architecture, Ingestion, Ranking, Integration, Engineering, Closing];

export function Artwork({ frame }: { frame: number }) {
  const cue = cues[indexAt(frame)],
    Scene = views[cue.scene];
  const m = motion(cue.scene, cue.step, frame - cue.start, cue.frame - cue.start);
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
      <Scene m={m} />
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
