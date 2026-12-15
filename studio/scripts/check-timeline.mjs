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
  assert.equal(scenes.length, 8);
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
  assert.equal(exportDuration, FPS * 320);
  for (const c of cues) {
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
