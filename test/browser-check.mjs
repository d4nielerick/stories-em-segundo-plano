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
  args: [
    "--autoplay-policy=no-user-gesture-required",
    "--disable-gpu",
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
  ],
});

const results = [];

try {
  const story = await browser.newPage();
  await story.goto(`http://127.0.0.1:${port}/stories/ana/1`, {
    waitUntil: "domcontentloaded",
  });
  await story.addScriptTag({ path: path.join(root, "logic.js") });
  await story.addScriptTag({ path: path.join(root, "page.js") });
  await story.evaluate(() => {
    document.documentElement.dataset.storiesBg = "on";
  });
  await story.click("body");
  await story.evaluate(async () => {
    const video = document.getElementById("story");
    await video.play();
  });

  const other = await browser.newPage();
  await other.goto("about:blank");
  await other.bringToFront();
  await new Promise((r) => setTimeout(r, 800));

  const hiddenState = await story.evaluate(() => {
    const video = document.getElementById("story");
    return {
      hidden: document.hidden,
      paused: video.paused,
      muted: video.muted,
    };
  });
  results.push(["background keeps playing", hiddenState.paused === false]);
  results.push(["volume stays unmuted", hiddenState.muted === false]);

  await story.evaluate(() => {
    document.documentElement.dataset.storiesBg = "off";
  });
  await new Promise((r) => setTimeout(r, 400));
  const offState = await story.evaluate(() => document.getElementById("story").paused);
  results.push(["toggle off pauses in background", offState === true]);

  const feed = await browser.newPage();
  await feed.goto(`http://127.0.0.1:${port}/`, { waitUntil: "domcontentloaded" });
  await feed.addScriptTag({ path: path.join(root, "logic.js") });
  await feed.addScriptTag({ path: path.join(root, "page.js") });
  await feed.evaluate(async () => {
    document.documentElement.dataset.storiesBg = "on";
    window.hiddenNotices = 0;
    document.addEventListener("visibilitychange", () => {
      window.hiddenNotices += 1;
    });
    const video = document.getElementById("story");
    await video.play();
  });
  const feedOther = await browser.newPage();
  await feedOther.goto("about:blank");
  await feedOther.bringToFront();
  await new Promise((r) => setTimeout(r, 800));
  const feedState = await feed.evaluate(() => ({
    paused: document.getElementById("story").paused,
    hiddenNotices: window.hiddenNotices,
  }));
  results.push(["feed page still pauses", feedState.paused === true]);
  results.push([
    "feed page does not get an extra hidden notice",
    feedState.hiddenNotices === 1,
  ]);

  const idleStory = await browser.newPage();
  await idleStory.goto(`http://127.0.0.1:${port}/stories/ana/1`, {
    waitUntil: "domcontentloaded",
  });
  await idleStory.addScriptTag({ path: path.join(root, "logic.js") });
  await idleStory.addScriptTag({ path: path.join(root, "page.js") });
  await idleStory.evaluate(() => {
    document.documentElement.dataset.storiesBg = "off";
    window.hiddenNotices = 0;
    document.addEventListener("visibilitychange", () => {
      window.hiddenNotices += 1;
    });
  });
  const idleOther = await browser.newPage();
  await idleOther.goto("about:blank");
  await idleOther.bringToFront();
  await new Promise((r) => setTimeout(r, 800));
  const idleNotices = await idleStory.evaluate(() => window.hiddenNotices);
  results.push([
    "a story page with the extension off does not get an extra hidden notice",
    idleNotices === 1,
  ]);

  const extensionPage = await browser.newPage();
  await extensionPage.goto("chrome://extensions");
  const loaded = await extensionPage.evaluate(() => {
    const manager = document.querySelector("extensions-manager");
    return Boolean(manager);
  });
  results.push(["chrome extensions page opens", loaded]);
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
