import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixture = fs.readFileSync(path.join(root, "test/fixture.html"));

const server = http.createServer((req, res) => {
  res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  res.end(fixture);
});

await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const { port } = server.address();

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: ["--autoplay-policy=no-user-gesture-required", "--disable-gpu"],
});

const results = [];

async function openStory(url, enabled) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.addScriptTag({ path: path.join(root, "logic.js") });
  await page.addScriptTag({ path: path.join(root, "page.js") });
  await page.evaluate((on) => {
    document.documentElement.dataset.storiesBg = on ? "on" : "off";
  }, enabled);
  return page;
}

async function hide(page) {
  const other = await browser.newPage();
  await other.goto("about:blank");
  await other.bringToFront();
  await new Promise((r) => setTimeout(r, 400));
  return other;
}

async function arm(page) {
  const already = await page.evaluate(() => Boolean(globalThis.StoriesBgLogic));
  if (!already) {
    await page.addScriptTag({ path: path.join(root, "logic.js") });
    await page.addScriptTag({ path: path.join(root, "page.js") });
  }
  await page.evaluate(() => {
    document.documentElement.dataset.storiesBg = "on";
  });
}

async function waitForPath(page, prefix, timeoutMs) {
  const start = Date.now();
  let armedPath = await page.evaluate(() => location.pathname);
  while (Date.now() - start < timeoutMs) {
    let current = "";
    try {
      current = await page.evaluate(() => location.pathname + location.search);
    } catch (error) {
      const message = String(error && error.message ? error.message : error);
      if (
        !message.includes("Execution context was destroyed") &&
        !message.includes("navigation")
      ) {
        throw error;
      }
      await new Promise((r) => setTimeout(r, 150));
      continue;
    }
    if (current.startsWith(prefix)) {
      if (!current.startsWith(armedPath)) await arm(page);
      return current;
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return page.evaluate(() => location.pathname + location.search);
}

try {
  const blocked = await openStory(`http://127.0.0.1:${port}/stories/ana/1`, false);
  await blocked.click("body");
  await blocked.evaluate(async () => {
    await document.getElementById("story").play();
  });
  await hide(blocked);
  await new Promise((r) => setTimeout(r, 1200));
  const blockedState = await blocked.evaluate(() => ({
    path: location.pathname,
    paused: document.getElementById("story").paused,
    seen: JSON.parse(localStorage.getItem("storiesSeen") || "[]"),
  }));
  results.push([
    "without the extension, a hidden story pauses and does not advance",
    blockedState.path === "/stories/ana/1" &&
      blockedState.paused === true &&
      blockedState.seen.length === 0,
  ]);

  const story = await openStory(`http://127.0.0.1:${port}/stories/ana/1`, true);
  await story.evaluate(() => localStorage.removeItem("storiesSeen"));
  await story.click("body");
  await story.evaluate(async () => {
    await document.getElementById("story").play();
  });
  const before = await story.evaluate(() => document.getElementById("story").currentTime);
  await hide(story);
  await new Promise((r) => setTimeout(r, 700));
  const hiddenPlay = await story.evaluate(() => {
    const video = document.getElementById("story");
    return {
      paused: video.paused,
      muted: video.muted,
      time: video.currentTime,
    };
  });
  results.push([
    "hidden video keeps playing with the same mute state",
    hiddenPlay.paused === false &&
      hiddenPlay.muted === false &&
      hiddenPlay.time > before,
  ]);

  await story.bringToFront();
  await new Promise((r) => setTimeout(r, 300));
  const returned = await story.evaluate(() => {
    const video = document.getElementById("story");
    const controls = document.getElementById("controls");
    return {
      hidden: document.hidden,
      paused: video.paused,
      time: video.currentTime,
      controlsHidden: controls.hidden,
      pauseLabel: document.getElementById("pause").textContent,
    };
  });
  results.push([
    "returning shows the video and controls from the current point",
    returned.hidden === false &&
      returned.paused === false &&
      returned.time >= hiddenPlay.time &&
      returned.controlsHidden === false &&
      returned.pauseLabel === "Pausar",
  ]);

  await hide(story);
  const photoPath = await waitForPath(story, "/stories/ana/2", 6000);
  const afterVideo = await story.evaluate(() =>
    JSON.parse(localStorage.getItem("storiesSeen") || "[]")
  );
  results.push([
    "hidden video advances to the next story of the same person",
    photoPath.startsWith("/stories/ana/2"),
  ]);
  results.push([
    "the advanced video counts as seen",
    afterVideo.includes("/stories/ana/1"),
  ]);

  const lastPath = await waitForPath(story, "/stories/ana/3", 6000);
  const afterPhoto = await story.evaluate(() =>
    JSON.parse(localStorage.getItem("storiesSeen") || "[]")
  );
  results.push([
    "hidden photo timer advances to the next story",
    lastPath.startsWith("/stories/ana/3"),
  ]);
  results.push([
    "the advanced photo counts as seen",
    afterPhoto.includes("/stories/ana/2"),
  ]);

  await arm(story);
  await story.evaluate(async () => {
    const video = document.getElementById("story");
    if (video && !video.hidden) await video.play().catch(() => {});
  });
  const finished = await (async () => {
    const start = Date.now();
    while (Date.now() - start < 7000) {
      const state = await story.evaluate(() => ({
        path: location.pathname,
        storyState: document.documentElement.dataset.storyState || "",
        seen: JSON.parse(localStorage.getItem("storiesSeen") || "[]"),
      }));
      if (state.storyState === "finished") return state;
      await new Promise((r) => setTimeout(r, 150));
    }
    return story.evaluate(() => ({
      path: location.pathname,
      storyState: document.documentElement.dataset.storyState || "",
      seen: JSON.parse(localStorage.getItem("storiesSeen") || "[]"),
    }));
  })();
  results.push([
    "the last story stays open and does not open another account",
    finished.path === "/stories/ana/3" && finished.storyState === "finished",
  ]);
  results.push([
    "the last story counts as seen",
    finished.seen.includes("/stories/ana/3"),
  ]);
} finally {
  await browser.close();
  server.close();
}

let failed = false;
for (const [name, ok] of results) {
  console.log(`${ok ? "ok" : "FAIL"} - ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
