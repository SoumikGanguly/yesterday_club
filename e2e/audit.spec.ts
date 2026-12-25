import { test, expect } from "@playwright/test";
test("responsive inventory and demo office", async ({ page: p }) => {
  test.setTimeout(150000);
  const errors: string[] = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("/admin");
  await p.getByText("Enter mock admin").click();
  await p.getByText("Seed samples").click();
  await expect(p.getByRole("status")).toContainText("fixtures ready");
  await p.getByRole("button", { name: "Production" }).click();
  const downloaded = p.waitForEvent("download");
  await p.getByText("Retry").click();
  expect((await downloaded).suggestedFilename()).toMatch(/pdf$/);
  await p.getByRole("button", { name: "Interchange" }).click();
  await expect(p.getByText("Download", { exact: true })).toHaveCount(2, {
    timeout: 20000,
  });
  await p.getByRole("button", { name: "CDR" }).click();
  await expect(p.getByRole("status")).toContainText("pending integration");
  const urls = [
    "/photobooks",
    "/photobooks/templates/yearbook",
    "/account/bookshelf",
    "/account/projects",
    "/account/passport",
    "/account/access",
    "/photobooks/assisted",
    "/photobooks/upload",
    "/studio/demo-traveller",
    "/studio/demo-traveller/review",
    "/cart",
    "/checkout",
    "/order/demo-order",
    "/contribute/unavailable",
    "/admin",
  ];
  for (const [i, path] of urls.entries()) {
    await p.goto(path);
    if (path === "/studio/demo-traveller")
      await expect(p.locator(".drawing canvas").first()).toBeVisible();
    await p.evaluate(() => document.fonts.ready);
    await expect(p.locator("main")).not.toBeEmpty();
    if (path === "/admin") await p.getByText("Enter mock admin").click();
    for (const width of [375, 820, 1360]) {
      await p.setViewportSize({ width, height: 850 });
      await p.screenshot({
        path: "test-results/audit/" + i + "-" + width + ".png",
      });
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      expect.soft(overflow, path + " at " + width).toBeLessThanOrEqual(1);
    }
  }
  expect(errors).toEqual([]);
});
test("quota error is visible and unsupported uploads do not replace a project", async ({
  page: p,
}) => {
  await p.goto("/studio/demo-traveller");
  await p
    .getByLabel("Upload photographs")
    .setInputFiles({
      name: "broken.jpg",
      mimeType: "image/jpeg",
      buffer: Buffer.from("abc"),
    });
  await expect(p.getByRole("status")).toContainText("broken.jpg");
  await p.evaluate(() => {
    const orig = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (v, k) {
      if (this.name === "books")
        throw new DOMException("Full", "QuotaExceededError");
      return orig.call(this, v, k);
    };
  });
  await p.getByLabel("Project title").fill("Unsaved");
  await expect(p.getByText(/Storage full/)).toBeVisible();
});
