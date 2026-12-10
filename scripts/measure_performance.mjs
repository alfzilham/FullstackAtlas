import process from "node:process";
import { chromium } from "playwright";

/* global window, PerformanceObserver, performance */

const browser = await chromium.launch({
  channel: process.env.CI ? undefined : "msedge",
  headless: true,
});
const url = process.env.ATLAS_URL || "http://127.0.0.1:4173/FullstackAtlas/";
const results = [];

for (const viewport of [
  { name: "desktop", width: 1280, height: 720 },
  { name: "mobile", width: 390, height: 844 },
]) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  if (viewport.name === "mobile") {
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 150,
      downloadThroughput: 1_600_000 / 8,
      uploadThroughput: 750_000 / 8,
    });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  }
  await page.addInitScript(() => {
    window.__atlasVitals = { lcp: 0, cls: 0, eventDuration: 0 };
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.__atlasVitals.lcp = Math.max(
          window.__atlasVitals.lcp,
          entry.startTime,
        );
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        if (!entry.hadRecentInput) window.__atlasVitals.cls += entry.value;
    }).observe({ type: "layout-shift", buffered: true });
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries())
        window.__atlasVitals.eventDuration = Math.max(
          window.__atlasVitals.eventDuration,
          entry.duration,
        );
    }).observe({ type: "event", buffered: true, durationThreshold: 16 });
  });
  await page.goto(url, { waitUntil: "networkidle" });
  await page.locator('.distribution-chart[role="img"]').waitFor();
  await page.getByRole("button", { name: "Buka pencarian global" }).click();
  await page.getByPlaceholder("Cari teknologi atau halaman...").fill("Astro");
  const measurement = await page.evaluate(() => {
    const navigation = performance.getEntriesByType("navigation")[0];
    const fcp = performance.getEntriesByName("first-contentful-paint")[0];
    return {
      fcpMs: Math.round(fcp?.startTime || 0),
      lcpMs: Math.round(window.__atlasVitals.lcp),
      cls: Number(window.__atlasVitals.cls.toFixed(4)),
      sampledEventDurationMs: Math.round(window.__atlasVitals.eventDuration),
      domContentLoadedMs: Math.round(navigation?.domContentLoadedEventEnd || 0),
      transferBytes: performance
        .getEntriesByType("resource")
        .reduce((sum, item) => sum + (item.transferSize || 0), 0),
    };
  });
  results.push({ viewport: viewport.name, ...measurement });
  await context.close();
}

await browser.close();
process.stdout.write(
  JSON.stringify(
    {
      url,
      browser: "Microsoft Edge headless",
      cache: "cold per viewport",
      profiles: [
        "desktop localhost unthrottled",
        "mobile simulated 1.6 Mbps, 150 ms latency, 4× CPU",
      ],
      results,
    },
    null,
    2,
  ) + "\n",
);
