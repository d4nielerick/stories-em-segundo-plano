import puppeteer from "puppeteer-core";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const browser = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome",
  headless: "new",
  args: [
    "--disable-gpu",
    `--disable-extensions-except=${root}`,
    `--load-extension=${root}`,
  ],
});

const results = [];

try {
  await new Promise((r) => setTimeout(r, 1000));
  const extensionTarget = (await browser.targets()).find(
    (target) =>
      target.type() === "service_worker" &&
      target.url().startsWith("chrome-extension://")
  );

  if (!extensionTarget) {
    console.log(
      "skip - this Chrome ignored --load-extension; use Load unpacked to test the real extension"
    );
  } else {
    results.push(["extension service worker loaded", true]);

    const extensionId = new URL(extensionTarget.url()).host;
    const popup = await browser.newPage();
    await popup.goto(`chrome-extension://${extensionId}/popup.html`);
    const label = await popup.$eval("#toggle", (el) => el.textContent);
    results.push(["popup starts enabled", label === "Ligado"]);
    await popup.click("#toggle");
    const off = await popup.$eval("#toggle", (el) => el.textContent);
    results.push(["popup can turn off", off === "Desligado"]);

    const page = await browser.newPage();
    const response = await page.goto("https://www.instagram.com/stories/instagram/", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await new Promise((r) => setTimeout(r, 1500));
    const injected = await page.evaluate(() => ({
      url: location.href,
      logic: Boolean(globalThis.StoriesBgLogic),
    }));
    const blocked =
      !response ||
      response.status() === 429 ||
      injected.url.includes("/accounts/login") ||
      injected.url.startsWith("chrome-error://");
    if (blocked) {
      console.log("skip - Instagram blocked or redirected this automated visit");
    } else {
      results.push(["instagram page opened", injected.url.includes("instagram.com")]);
      results.push(["story logic injected on instagram", injected.logic === true]);
    }
  }
} catch (error) {
  console.error(error);
  results.push(["extension check completed", false]);
} finally {
  await browser.close();
}

let failed = false;
for (const [name, ok] of results) {
  console.log(`${ok ? "ok" : "FAIL"} - ${name}`);
  if (!ok) failed = true;
}
if (failed) process.exit(1);
