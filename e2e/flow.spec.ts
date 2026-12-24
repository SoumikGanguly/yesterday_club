import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
test("inspect first page", async ({ page }) => {
  page.on("console", (m) => console.log(m.text()));
  await page.goto("/photobooks/upload");
  const pdf = await PDFDocument.create();
  pdf.addPage([360, 720]);
  await page.getByLabel("Choose PDF").setInputFiles({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await pdf.save()),
  });
  await expect(page.getByText(/127 × 254/)).toBeVisible();
});
test("mobile collection filters", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/account/bookshelf?utm_source=instagram");
  await expect(page.locator(".volume")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    375,
  );
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Personal" }).click();
  await expect(page.getByText(/No books here/)).toBeVisible();
});

