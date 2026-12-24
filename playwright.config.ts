import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";
export default defineConfig({
  testDir: "e2e",
  use: {
    baseURL: "http://127.0.0.1:3157",
    channel: existsSync(
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    )
      ? "msedge"
      : undefined,
  },
  globalSetup: "./e2e/server.ts",
});
