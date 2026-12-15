import { memo, useState, useEffect, useLayoutEffect, useRef, useCallback } from "react";
import { createRoot } from "react-dom/client";
import { Player, type PlayerRef } from "@remotion/player";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Maximize,
  MonitorPlay,
  NotebookPen,
  RotateCcw,
  SkipBack,
  SkipForward,
  Undo2,
} from "lucide-react";
import { assets } from "../.generated/assets";
import { Artwork, Live } from "./artwork";
import { Typeface, num } from "./design";
import {
  type Action,
  cues,
  scenes,
  duration,
  exportDuration,
  FPS,
  WIDTH,
  HEIGHT,
  prompts,
  destination,
  time,
} from "./timeline";
import css from "./studio.css";

const output = location.pathname === "/output";
const outputURL = location.origin + "/output";
const initial = Number(document.getElementById("root")!.dataset.cue);
type CueEvent = { index: number; play: boolean };
function usePlayback() {
  const player = useRef<PlayerRef>(null);
  const lock = useRef(true);
  const [connected, setConnected] = useState(false);
  const [command, setCommand] = useState<CueEvent>({ index: initial, play: false });
  const [busy, setBusy] = useState(false);
  const { index, play } = command,
    cue = cues[index];
  useEffect(() => {
    const events = new EventSource("/events");
    events.onmessage = (e) => {
      const next: CueEvent = JSON.parse(e.data);
      lock.current = true;
      setCommand(next);
      setConnected(true);
    };
    events.onerror = () => setConnected(false);
    return () => events.close();
  }, []);
  useLayoutEffect(() => {
    const ref = player.current!;
    // A dropped final frame must never leave a partially revealed checkpoint.
    const release = () => {
      // Seeking to the composition's final frame also emits ended.
      ref.removeEventListener("ended", release);
      if (ref.getCurrentFrame() !== cue.frame) ref.seekTo(cue.frame);
      lock.current = false;
      setBusy(false);
    };
    ref.pause();
    if (!play) {
      release();
      return;
    }
    setBusy(true);
    ref.seekTo(cue.start);
    ref.addEventListener("ended", release);
    const id = requestAnimationFrame(() => ref.play());
    return () => {
      cancelAnimationFrame(id);
      ref.removeEventListener("ended", release);
    };
  }, [command]);
  const go = useCallback(
    async (action: Action) => {
      if (lock.current || output || !connected) return;
      const target = destination(index, action);
      if (target === index && action !== "replay") return;
      const play = action === "advance" || action === "replay";
      lock.current = true;
      try {
        const response = await fetch(`/cue/${target}/${play ? "play" : "hold"}`, { method: "POST" });
        if (!response.ok) throw Error();
      } catch {
        lock.current = false;
        setConnected(false);
      }
    },
    [index, connected],
  );
  const preview = (
    <div className="canvas" data-index={index} data-running={busy}>
      <Player
        ref={player}
        component={Live}
        fps={FPS}
        compositionWidth={WIDTH}
        compositionHeight={HEIGHT}
        durationInFrames={duration}
        initialFrame={cues[initial].frame}
        outFrame={cue.frame}
        controls={false}
        moveToBeginningWhenEnded={false}
        doubleClickToFullscreen={false}
        clickToPlay={false}
        spaceKeyToPlayOrPause={false}
        style={{ width: "100%", height: "100%" }}
      />
    </div>
  );
  return { preview, go, cue, index, busy, connected };
}
const Thumbnail = memo(({ scene }: { scene: number }) => (
  <div className="thumb" aria-hidden>
    <Artwork frame={cues[scenes[scene].last].frame} />
  </div>
));

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, set] = useState(false);
  return (
    <button
      title={value}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        set(true);
        setTimeout(() => set(false), 1500);
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : label}
    </button>
  );
}

function Studio() {
  const { preview, go, cue, index, busy, connected } = usePlayback();
  const [present, setPresent] = useState(false);
  const [obs, setOBS] = useState(false);
  const { scene, step } = cue,
    chapter = scenes[scene],
    count = chapter.last - chapter.first + 1;
  const complete = index === cues.length - 1 && !busy;
  useEffect(() => {
    if (output) return;
    const change = () => setPresent(!!document.fullscreenElement);
    const key = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (e.key === "Escape") {
        setOBS(false);
        setPresent(false);
        if (document.fullscreenElement) void document.exitFullscreen();
      }
      if (e.code === "Space" || e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        if (!e.repeat) void go(e.key === "ArrowLeft" ? "back" : "advance");
      }
    };
    document.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", change);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", change);
    };
  }, [go]);
  if (output) return <div className="clean">{preview}</div>;
  const locked = busy || !connected;
  return (
    <div className={present ? "shell presenting" : "shell"}>
      <aside>
        <div className="brand">
          <img width="165" src={assets.logo} />
          <span>Content Studio</span>
        </div>
        <div className="scene-head">
          <b>Scenes</b>
          <span>{time(exportDuration / FPS)} export</span>
        </div>
        <nav>
          {scenes.map((s, i) => (
            <button key={s.title} aria-current={scene === i} disabled={locked} onClick={() => go(s.first)}>
              <Thumbnail scene={i} />
              <span>
                <strong>{s.title}</strong>
                <small>
                  {num(i + 1)} &nbsp; · &nbsp; {time(s.seconds)}
                </small>
              </span>
            </button>
          ))}
        </nav>
        <button className="reset" disabled={locked} onClick={() => go("restart")}>
          <Undo2 />
          Reset presentation
        </button>
      </aside>
      <main>
        <header>
          <div>
            <div className="eyebrow">HiringCafe &nbsp; / &nbsp; Take-home</div>
            <h1>{chapter.title}</h1>
          </div>
          <div className="buttons">
            <button aria-expanded={obs} onClick={() => setOBS(!obs)}>
              <MonitorPlay />
              OBS output
            </button>
            {obs && (
              <div className="popup">
                <b>Browser source · 1920 × 1080</b>
                <code>{outputURL}</code>
                <div className="buttons">
                  <CopyButton label="Copy URL" value={outputURL} />
                  <a target="_blank" rel="noreferrer" href="/output">
                    <ExternalLink />
                    Open
                  </a>
                </div>
              </div>
            )}
            <button
              onClick={() => {
                setOBS(false);
                setPresent(true);
                document.documentElement.requestFullscreen?.().catch(() => {});
              }}
            >
              <Maximize />
              Fullscreen
            </button>
          </div>
        </header>
        <section className="stage">{preview}</section>
        <section className="deck">
          <div className="info">
            <div>
              <strong>
                Scene {scene + 1} / {scenes.length}
              </strong>
              <span>
                Checkpoint {step + 1} / {count}
              </span>
            </div>
            <div className="bars">
              {Array.from({ length: count }, (_, i) => (
                <button
                  key={i}
                  disabled={locked}
                  title={cues[chapter.first + i].label}
                  aria-label={cues[chapter.first + i].label}
                  onClick={() => go(chapter.first + i)}
                  className={step >= i ? "filled" : ""}
                />
              ))}
            </div>
            <span className={connected ? "status" : "offline"}>
              {!connected ? "Disconnected" : complete ? "Complete" : busy ? "Playing" : "On hold"}
            </span>
          </div>
          <div className="transport">
            <div className="buttons">
              <button disabled={locked || scene === 0} onClick={() => go("prev")} title="Previous scene">
                <SkipBack />
                <span>Prev scene</span>
              </button>
              <button
                disabled={locked || scene === scenes.length - 1}
                onClick={() => go("next")}
                title="Next scene"
              >
                <span>Next scene</span>
                <SkipForward />
              </button>
            </div>
            <div className="buttons">
              <button disabled={locked || !index} onClick={() => go("back")}>
                <ChevronLeft />
                Back
              </button>
              <button disabled={locked} onClick={() => go("replay")}>
                <RotateCcw />
                Replay
              </button>
              <button className="primary" disabled={locked || complete} onClick={() => go("advance")}>
                {complete ? "Complete" : "Advance"}
                <ArrowRight />
              </button>
            </div>
            <button className="ghost" disabled={locked} onClick={() => go("reset")}>
              <Undo2 />
              Reset scene
            </button>
          </div>
          <div className="notes">
            <div className="notes-title">
              <span>
                <NotebookPen />
                {cue.label}
              </span>
              <div className="buttons">
                {scene === 1 && step < 5 && (
                  <button onClick={() => go(chapter.last)} disabled={locked}>
                    Return from demo
                    <ChevronRight />
                  </button>
                )}
                {cue.prompt !== undefined && (
                  <CopyButton key={cue.prompt} label="Copy prompt" value={prompts[cue.prompt]} />
                )}
              </div>
            </div>
            <p>{cue.note}</p>
          </div>
          <footer>
            <kbd>Space</kbd> or <kbd>→</kbd> Advance <kbd>←</kbd> Back <kbd>Esc</kbd> Exit fullscreen
          </footer>
        </section>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <>
    <style>{css}</style>
    <Typeface />
    <Studio />
  </>,
);
