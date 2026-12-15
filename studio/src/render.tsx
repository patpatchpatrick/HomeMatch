import { Composition, registerRoot } from "remotion";
import { Fixed } from "./artwork";
import { FPS, WIDTH, HEIGHT, exportDuration } from "./timeline";
registerRoot(() => (
  <Composition
    id="HomeMatch"
    component={Fixed}
    width={WIDTH}
    height={HEIGHT}
    fps={FPS}
    durationInFrames={exportDuration}
  />
));
