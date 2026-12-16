import { test } from "node:test";
import assert from "node:assert/strict";
import {
  scenes,
  cues,
  duration,
  exportDuration,
  exportFrame,
  FPS,
  indexAt,
  destination,
} from "../src/timeline.ts";

test("ordered checkpoints cover the composition exactly", () => {
  assert.equal(scenes.length, 12);
  assert.deepEqual(
    scenes.slice(0, 3).map((s) => s.title),
    ["Cover", "Approach", "System architecture"],
  );
  assert.equal(scenes[1].last - scenes[1].first + 1, 5);
  assert.ok(scenes[1].seconds >= 35 && scenes[1].seconds <= 45);
  let boundary = 0;
  for (const [i, c] of cues.entries()) {
    assert.equal(c.start, boundary);
    assert.equal(indexAt(c.start + 1), i);
    assert.equal(indexAt(c.frame), i);
    assert.ok(c.frame > boundary && c.frame < duration);
    assert.ok(c.note && c.label);
    assert.equal(scenes[c.scene].first + c.step, i);
    boundary = c.frame;
  }
  assert.equal(boundary + 1, duration);
});
test("each export segment settles and holds inside the manual timeline", () => {
  assert.equal(exportDuration, cues[scenes.at(-1).first].exportStart);
  assert.ok(exportDuration === FPS * 415);
  for (const c of cues.filter((c) => c.exportStart < exportDuration)) {
    const next = c.exportStart + c.seconds * FPS;
    assert.equal(exportFrame(c.exportStart), c.start);
    assert.equal(exportFrame(next - 1), c.frame);
    for (let i = c.exportStart; i < next; i++)
      assert.equal(exportFrame(i), Math.min(c.frame, c.start + i - c.exportStart));
  }
});
test("navigation across scenes, resets and endpoint clamping", () => {
  const end = cues.length - 1;
  for (const [i, c] of cues.entries()) {
    assert.equal(destination(i, "advance"), Math.min(end, i + 1));
    assert.equal(destination(i, "back"), Math.max(0, i - 1));
    assert.equal(destination(i, "replay"), i);
    assert.equal(destination(i, "reset"), scenes[c.scene].first);
    assert.equal(destination(i, "restart"), 0);
    assert.equal(destination(i, "next"), scenes[c.scene + 1]?.first ?? i);
    assert.equal(destination(i, "prev"), scenes[c.scene - 1]?.first ?? 0);
  }
});

test("the main export closes before optional code and quota examples", () => {
  const appendix = scenes.at(-1);
  assert.match(appendix.title, /Appendix/);
  assert.equal(cues[appendix.first - 1].label, "Closing");
  assert.equal(exportFrame(exportDuration - 1), cues[appendix.first - 1].frame);
  assert.equal(cues.length, 59);
  const compare = cues.findIndex((c) => c.label === "Compare the trade-off");
  assert.equal(cues[compare + 1].label, "What the tests prove");
  assert.equal(cues[compare + 2].label, "When a request goes wrong");
  assert.equal(cues[compare + 3].label, "Future work");
});
