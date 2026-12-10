import { defineConfig } from "playwright/test";
import process from "node:process";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  use: {
    baseURL: "http://127.0.0.1:5173/FullstackAtlas/",
    browserName: "chromium",
    channel: process.env.CI ? undefined : "msedge",
  },
  webServer: {
    command: "pnpm dev --host 127.0.0.1",
    url: "http://127.0.0.1:5173/FullstackAtlas/",
    reuseExistingServer: true,
    timeout: 30_000,
  },
});
