import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  expect: { timeout: 15_000 },
  use: { baseURL: "http://localhost:3000", channel: "chrome", viewport: { width: 1280, height: 900 }, acceptDownloads: true, permissions: ["clipboard-read", "clipboard-write"] },
});
