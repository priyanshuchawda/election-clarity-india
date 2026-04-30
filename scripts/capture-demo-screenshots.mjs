import { mkdir } from "node:fs/promises";
import path from "node:path";

import { chromium } from "@playwright/test";

const baseUrl = process.env.SCREENSHOT_BASE_URL ?? "http://127.0.0.1:3000";
const outputDir = path.resolve("evidence/screenshots");

const captures = [
  {
    route: "/",
    path: "home-desktop-2026-04-30.png",
    viewport: { width: 1440, height: 1000 },
  },
  {
    route: "/timeline",
    path: "timeline-mobile-2026-04-30.png",
    viewport: { width: 390, height: 844 },
  },
  {
    route: "/simulator",
    path: "simulator-desktop-2026-04-30.png",
    viewport: { width: 1440, height: 1000 },
  },
];

await mkdir(outputDir, { recursive: true });

const browser = await chromium.launch({ headless: true });

try {
  for (const capture of captures) {
    const page = await browser.newPage({ viewport: capture.viewport });
    await page.goto(new URL(capture.route, baseUrl).toString(), { waitUntil: "networkidle" });
    await page.screenshot({
      path: path.join(outputDir, capture.path),
      fullPage: true,
    });
    await page.close();
  }
} finally {
  await browser.close();
}
