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

async function openStory(url) {
  const page = await browser.newPage();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.addScriptTag({ path: path.join(root, "logic.js") });
  await page.addScriptTag({ path: path.join(root, "page.js") });
  await page.evaluate(() => {
    document.documentElement.dataset.storiesBg = "on";
  });
  return page;
}

async function hide(page) {
  const other = await browser.newPage();
  await other.goto("about:blank");
  await other.bringToFront();
  await new Promise((r) => setTimeout(r, 700));
  return other;
}

try {
  const story = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await story.click("body");
  await story.evaluate(async () => {
    await document.getElementById("story").play();
  });
  await story.click("#pause");
  await new Promise((r) => setTimeout(r, 400));
  const pausedOnScreen = await story.evaluate(() => document.getElementById("story").paused);
  results.push(["pause button keeps the story paused while the tab is visible", pausedOnScreen === true]);
  await hide(story);
  const manual = await story.evaluate(() => document.getElementById("story").paused);
  results.push(["manual pause stays paused in background", manual === true]);

  await story.bringToFront();
  await new Promise((r) => setTimeout(r, 300));
  const returnedPaused = await story.evaluate(() => document.getElementById("story").paused);
  await hide(story);
  const pausedAgain = await story.evaluate(() => document.getElementById("story").paused);
  results.push([
    "manual pause stays paused after returning and leaving again",
    returnedPaused === true && pausedAgain === true,
  ]);

  await story.evaluate(async () => {
    const video = document.getElementById("story");
    await video.play().catch(() => {});
    video.pause();
  });
  await new Promise((r) => setTimeout(r, 50));
  await new Promise((r) => setTimeout(r, 400));
  const pausedAfterBackgroundAttempt = await story.evaluate(
    () => document.getElementById("story").paused
  );
  results.push([
    "manual pause stays paused if playback is attempted in the background",
    pausedAfterBackgroundAttempt === true,
  ]);

  await story.bringToFront();
  await new Promise((r) => setTimeout(r, 200));
  await story.click("body");
  await story.evaluate(async () => {
    await document.getElementById("story").play();
  });
  const resumedByUser = await story.evaluate(() => document.getElementById("story").paused);
  results.push(["a tap can resume a manually paused story", resumedByUser === false]);

  const resume = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await resume.click("body");
  await resume.evaluate(async () => {
    await document.getElementById("story").play();
  });
  const before = await resume.evaluate(() => document.getElementById("story").currentTime);
  await hide(resume);
  await resume.bringToFront();
  await new Promise((r) => setTimeout(r, 400));
  const after = await resume.evaluate(() => {
    const video = document.getElementById("story");
    return { paused: video.paused, time: video.currentTime, hidden: document.hidden };
  });
  results.push([
    "returning to the tab keeps the story playing from the current point",
    after.paused === false && after.time >= before && after.hidden === false,
  ]);

  const hold = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await hide(hold);
  await hold.evaluate(() => {
    history.pushState({}, "", "/stories/bia/9");
  });
  await new Promise((r) => setTimeout(r, 500));
  const heldPath = await hold.evaluate(() => location.pathname);
  results.push(["background does not stay on another account", heldPath.startsWith("/stories/ana/")]);

  const reloadHold = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await reloadHold.click("body");
  await reloadHold.evaluate(async () => {
    await document.getElementById("story").play();
  });
  await new Promise((r) => setTimeout(r, 700));
  const beforeReload = await reloadHold.evaluate(() => document.getElementById("story").currentTime);
  await hide(reloadHold);
  await Promise.all([
    reloadHold.waitForNavigation({ waitUntil: "domcontentloaded" }),
    reloadHold.evaluate(() => {
      location.assign("/stories/bia/9");
    }),
  ]);
  await reloadHold.addScriptTag({ path: path.join(root, "logic.js") });
  await reloadHold.addScriptTag({ path: path.join(root, "page.js") });
  await reloadHold.evaluate(() => {
    document.documentElement.dataset.storiesBg = "on";
  });
  await hide(reloadHold);
  await reloadHold.waitForFunction(() => location.pathname.startsWith("/stories/ana/"), {
    timeout: 3000,
  }).catch(() => {});
  await reloadHold.addScriptTag({ path: path.join(root, "logic.js") });
  await reloadHold.addScriptTag({ path: path.join(root, "page.js") });
  await reloadHold.evaluate(() => {
    document.documentElement.dataset.storiesBg = "on";
  });
  await hide(reloadHold);
  await new Promise((r) => setTimeout(r, 500));
  const reloaded = await reloadHold.evaluate(() => {
    const video = document.getElementById("story");
    return {
      path: location.pathname,
      paused: video.paused,
      muted: video.muted,
      time: video.currentTime,
    };
  });
  results.push([
    "background reload does not stay on another account",
    reloaded.path.startsWith("/stories/ana/"),
  ]);
  results.push([
    "background reload keeps the story playing from the current point",
    reloaded.paused === false &&
      reloaded.muted === false &&
      reloaded.time >= beforeReload - 0.15,
  ]);

  const poisoned = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await hide(poisoned);
  await poisoned.evaluate(() => {
    sessionStorage.setItem(
      "storiesBgCurrentPerson",
      JSON.stringify({
        username: "ana",
        href: "https://evil.example/phish",
      })
    );
    history.pushState({}, "", "/stories/bia/9");
  });
  await new Promise((r) => setTimeout(r, 600));
  const poisonedState = await poisoned.evaluate(() => ({
    path: location.pathname,
    host: location.host,
  }));
  results.push([
    "a poisoned story lock does not leave the current site",
    poisonedState.host.startsWith("127.0.0.1") &&
      poisonedState.path.startsWith("/stories/"),
  ]);

  const leftStories = await openStory(`http://127.0.0.1:${port}/stories/ana/1`);
  await hide(leftStories);
  await leftStories.evaluate(() => {
    history.pushState({}, "", "/");
  });
  await new Promise((r) => setTimeout(r, 600));
  const leftPath = await leftStories.evaluate(() => location.pathname);
  results.push([
    "leaving stories in the background does not reopen the viewer",
    leftPath === "/",
  ]);

  const photo = await openStory(`http://127.0.0.1:${port}/stories/ana/2?kind=photo`);
  const photoBefore = await photo.evaluate(() => Number(document.getElementById("timer").textContent));
  await hide(photo);
  await new Promise((r) => setTimeout(r, 500));
  const photoAfter = await photo.evaluate(() => Number(document.getElementById("timer").textContent));
  results.push(["photo timer keeps running in background", photoAfter > photoBefore]);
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
