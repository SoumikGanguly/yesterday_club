import { test, expect } from "@playwright/test";
const url = "/photobooks?utm_source=instagram&utm_campaign=goa&unrelated=1";
for (const width of [390, 820, 1440]) {
  test("photobooks " + width, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(url);
    await page
      .locator(".hero img")
      .evaluate((e: HTMLImageElement) => e.decode());
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: "test-results/landing-" + width + ".png" });
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("dialog")).toContainText("guest");
    await page.getByRole("button", { name: "Close" }).click();
    await page.getByRole("link", { name: "Explore our books" }).click();
    await expect(page.locator("#books")).toBeInViewport();
    await expect(page.locator("#books b")).toHaveText([
      "From ₹699",
      "From ₹1,499",
      "From ₹1,799",
    ]);
    await page.getByRole("link", { name: "Make a book" }).first().click();
    await expect(page.locator("#create")).toBeInViewport();
    await page.getByText("Explore templates").click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByText("Get it designed").click();
    await dialog.getByText("Start a design brief").click();
    await expect(page).toHaveURL(
      /assisted\?utm_source=instagram&utm_campaign=goa$/,
    );
    await page.locator("textarea").fill("A coastal holiday");
    await expect(page.getByText("Save enquiry")).toBeVisible();

    await page.getByText("Back to photobooks").click();
    await page.getByText("Upload your design").first().click();
    await dialog.getByText("Choose a PDF").click();
    await expect(page).toHaveURL(
      /upload\?utm_source=instagram&utm_campaign=goa$/,
    );
    const events = await page.evaluate(() =>
      JSON.parse(sessionStorage.getItem("yc:events") || "[]").map(
        (e: { name: string }) => e.name,
      ),
    );
    expect(events).toEqual([
      "landing_page_viewed",
      "creation_pathway_selected",
      "template_modal_opened",
      "creation_pathway_selected",
      "assisted_design_enquiry_initiated",
      "landing_page_viewed",
      "creation_pathway_selected",
      "manual_upload_initiated",
    ]);
  });
}

test("navigation, FAQ and collection preview", async ({ page }) => {
  await page.goto(url);
  await page.getByRole("link", { name: "How it works" }).click();
  await expect(page.locator("#how")).toBeInViewport();
  await page.getByRole("link", { name: "Inside the Club" }).click();
  await expect(page.locator("#club")).toBeInViewport();
  await page.locator("summary").first().click();
  await expect(page.locator("details").first()).toHaveAttribute("open", "");
  await page.evaluate(async () => {
    await Promise.all(
      [...document.images].map((img) => {
        img.loading = "eager";
        return img.decode();
      }),
    );
  });
  await page.screenshot({ path: "test-results/full.png", fullPage: true });
  await page.getByText("Explore My Bookshelf").click();
  await expect(page).toHaveURL(
    /bookshelf\?utm_source=instagram&utm_campaign=goa$/,
  );
});

test("formats reset to base before design", async ({ page }) => {
  await page.goto("/photobooks/templates/traveller");
  await page.getByRole("button", { name: "Softcover" }).click();
  await page.getByLabel("Size & orientation").selectOption("Softcover-0");
  await expect(page.locator(".price")).toHaveText("₹699");
  await expect(page.locator(".count b")).toHaveText("24");
  await page.getByRole("button", { name: "More pages" }).click();
  await expect(page.locator(".price")).toHaveText("₹798");
});
