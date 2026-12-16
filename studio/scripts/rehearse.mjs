import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { chromium } from "playwright-core";
import { cues, scenes, verifiedTests } from "../src/timeline.ts";

// Independent server so rehearsals never advance an active recording.
const port = 3211;
const url = "http://127.0.0.1:" + port;
const server = spawn(process.execPath, ["scripts/server.mjs"], {
  env: { ...process.env, STUDIO_PORT: String(port) },
  stdio: ["ignore", "pipe", "inherit"],
});
let browser;
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Test server exited");
    }),
  ]);
  browser = await chromium.launch({ channel: "chrome" });
  const control = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const output = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  const errors = [];
  for (const page of [control, output]) {
    page.setDefaultTimeout(10000);
    page.on("pageerror", (e) => errors.push(e.message));
    await page.route("**/*", (route) =>
      route
        .request()
        .url()
        .startsWith(url + "/")
        ? route.continue()
        : route.abort(),
    );
  }
  await Promise.all([control.goto(url), output.goto(url + "/output")]);
  const button = (name) => control.getByRole("button", { name, exact: true });
  const captures = process.env.STUDIO_STILLS;
  const wait = async (i) => {
    const selector = `.canvas[data-index="${i}"][data-running=false] [data-frame="${cues[i].frame}"]`;
    await Promise.all([control, output].map((page) => page.locator(selector).waitFor()));
    if (captures)
      await output.screenshot({ path: `${captures}/${String(i).padStart(2, "0")}.jpg`, quality: 93 });
  };
  await control.locator(".status").waitFor();
  await wait(0);
  assert.equal(await output.locator("button,aside,header,footer").count(), 0);
  assert.deepEqual(await output.locator(".canvas").boundingBox(), { x: 0, y: 0, width: 1920, height: 1080 });
  await output.getByText("Conversational home search in ChatGPT", { exact: true }).waitFor();
  await button("Fullscreen").click();
  await control.locator(".presenting").waitFor();
  assert.equal(await control.locator("button:visible").count(), 0);
  await control.keyboard.press("Space");
  await control.keyboard.press("ArrowRight");
  await wait(1);
  await control.waitForTimeout(1100);
  await wait(1);
  await control.keyboard.press("ArrowLeft");
  await wait(0);
  await control.keyboard.press("Escape");
  await control.locator("header").waitFor();
  await button("Next scene").click();
  await wait(scenes[1].first);
  await output.getByText("How do people actually search for homes?", { exact: true }).waitFor();
  await button("Prev scene").click();
  await wait(0);
  assert.equal(await control.locator("h1").innerText(), "Cover");
  await control.locator("nav button").nth(2).click();
  await wait(scenes[2].first);
  assert.equal(await control.locator("h1").innerText(), "System architecture");
  await output.getByText("A modular monolith in TypeScript").waitFor();
  await control.locator(".bars button").nth(5).click();
  await wait(scenes[2].first + 5);
  for (const label of [
    "Providers",
    "Ingestion",
    "Storage",
    "Widget",
    "MCP server",
    "Search",
    "Conversational search",
    "Interactive React UI",
    "search_homes",
    "get_home_details",
    "compare_homes",
    "get_coverage",
    "check_connection",
  ])
    await output.getByText(label, { exact: true }).waitFor();
  await button("Reset scene").click();
  await wait(scenes[2].first);
  await control.locator("nav button").nth(1).click();
  await wait(scenes[1].first);
  await button("Reset presentation").click();
  await wait(0);
  await button("Replay").click();
  await control.locator(".canvas[data-running=true]").waitFor();
  await wait(0);
  await button("Advance").click();
  await wait(1);
  for (let i = 2; i < cues.length; i++) {
    await control.keyboard.press(i % 2 ? "Space" : "ArrowRight");
    await wait(i);
    const overflow = await output.evaluate(() =>
      [...document.querySelectorAll("[data-frame] div")]
        .filter(
          (el) => el.clientWidth && el.scrollWidth > el.clientWidth + 3 && el.style.overflow !== "hidden",
        )
        .map((el) => el.innerText.slice(0, 40)),
    );
    assert.deepEqual(overflow, [], "Layout overflow at " + i + " " + overflow.join(", "));
    if (i === scenes[1].last) {
      for (const label of [
        "Providers & Ingestion",
        "Search Registry",
        "Preference Ranking",
        "PostgreSQL & PostGIS",
      ])
        await output.getByText(label, { exact: true }).waitFor();
      await button("Replay").click();
      await control.locator(".canvas[data-running=true]").waitFor();
      await wait(i);
    }
    const [testing, handling] = scenes.slice(-4, -2);
    if (i >= testing.first && i <= testing.last) {
      const frame = await output.locator("[data-frame]").textContent();
      for (const label of [
        "Unit Tests",
        "Database Integration",
        "MCP Integration",
        "UI Components",
        "End-to-End",
        "Manual",
        "Automated + manual",
      ])
        assert.ok(frame.includes(label));
      assert.equal(frame.includes(`${verifiedTests} automated tests passing`), i === testing.last);
    }
    if (i >= handling.first && i <= handling.last) {
      const frame = await output.locator("[data-frame]").textContent();
      assert.ok(frame.includes("Search Request"));
      for (const label of ["No Matches", "No Coverage", "Missing Data", "System Error", "Retry guidance"])
        assert.equal(frame.includes(label), i > handling.first);
      assert.equal(frame.includes("Never invent facts or silently relax requirements."), i === handling.last);
      if (i === handling.first + 1) {
        await button("Replay").click();
        await control.locator(".canvas[data-running=true]").waitFor();
        await wait(i);
      }
    }
    if (i === scenes[5].first) await output.getByText("src/search/fields.ts", { exact: true }).waitFor();
    if (i === scenes[5].first + 1) {
      const frame = await output.locator("[data-frame]").textContent();
      assert.ok(frame.includes('minBedrooms: ["bedrooms", "gte"]'));
      assert.ok(frame.includes('minWalkabilityIndex: ["walkability", "gte"]'));
    }
    if (i === scenes[5].last) await output.getByText("60 / 100 preference fit", { exact: true }).waitFor();
    if (i === scenes[6].last - 1) {
      const frame = await output.locator("[data-frame]").innerText();
      for (const text of ["Meyer Park is 0.14 miles away.", "3 ÷ 5 × 100", "Both facts are known."])
        assert.ok(frame.includes(text));
    }
    if (i === scenes[6].last) {
      const frame = await output.locator("[data-frame]").textContent();
      assert.ok(frame.includes("ORDER BY score DESC, misses, id, offer"));
      assert.ok(frame.includes("LIMIT 6 OFFSET 0"));
    }
    if (i === scenes[7].first || i === scenes[7].first + 1)
      await output.getByText("HomeMatch MCP tools", { exact: true }).waitFor();
    if (i === scenes[7].first + 3) {
      const frame = await output.locator("[data-frame]").innerText();
      assert.ok(frame.includes('proxyFor: "office space"'));
      assert.ok(frame.includes("an office is unverified"));
    }
    if (i === scenes[7].last) {
      const sample = output.locator("[data-response]");
      const { structuredContent, content, _meta } = JSON.parse(await sample.textContent());
      assert.equal(structuredContent.total, 206);
      assert.equal(content[0].type, "text");
      assert.deepEqual(_meta.galleries[structuredContent.homes[0].listingId], []);
      const bounds = await sample.boundingBox();
      assert.ok(bounds.y + bounds.height < 970, "Response overlaps the source caption");
    }
    if (i === scenes.at(-2).last) {
      const closing = await output.locator("[data-frame]").textContent();
      assert.ok(closing.includes("Hiring.Cafe"));
      assert.ok(!closing.includes("Founding Product Engineer"));
      assert.equal(await control.locator(".status").textContent(), "End of talk");
      assert(await button("Appendix").isVisible());
    }
    if (cues[i].step === 0) console.log("Scene", cues[i].title);
  }
  await control.keyboard.press("Space");
  await wait(cues.length - 1);
  assert.equal(await control.locator(".status").textContent(), "Complete");
  await output.reload();
  await wait(cues.length - 1);
  await button("Back").click();
  await wait(cues.length - 2);
  await button("Reset presentation").click();
  await wait(0);
  assert.deepEqual(errors, []);
  console.log("Both views settled on all", cues.length, "checkpoints.");
} finally {
  // End both event streams before closing the browser.
  server.kill();
  await browser?.close();
}
