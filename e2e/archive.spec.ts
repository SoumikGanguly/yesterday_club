import { test, expect } from "@playwright/test";
test("shared navigation, Discover paths and shop catalogue", async ({
  page: p,
}) => {
  await p.goto("/");
  const header = p.getByRole("banner");
  const menu = await header.innerText();
  await header.getByText("Make a book").click();
  await expect(p.locator(".ad")).toBeVisible();
  expect(await header.innerText()).toBe(menu);
  await header.getByRole("button", { name: "Discover menu" }).click();
  await expect(header.locator(".yc-menu a")).toHaveText([
    "By artists",
    "By works",
    "By collections",
  ]);
  await header.getByText("By artists").click();
  await expect(
    p.getByRole("heading", { name: "Meet the artists." }),
  ).toBeVisible();
  await p.locator(".archive-nav").getByText("By collections").click();
  await p
    .locator(".collection-list")
    .getByText("Change", { exact: true })
    .click();
  await expect(p.locator(".proof-frame")).toBeVisible();
  await p.getByLabel("Enlarge photograph").click();
  await p.keyboard.press("ArrowRight");
  await expect(p.getByRole("dialog")).toContainText("02 / 09");
  await p.keyboard.press("Escape");
  await header.getByRole("button", { name: "Shop menu" }).click();
  await expect(header.locator(".yc-menu")).not.toContainText(
    /gift|paper things|journals|notebooks/i,
  );
  await header.getByText("All things").click();
  await expect(p.locator(".archive-grid a")).toHaveCount(3);
  await p.locator(".archive-nav").getByText("Zines").click();
  await p.getByText("Upload a PDF").click();
  await expect(
    p.getByRole("heading", { name: "Print your zine", exact: true }),
  ).toBeVisible();
  await expect(p.locator(".price")).toHaveText("₹699");
});
test("private zine through design, restoration, approval and bag", async ({
  page: p,
}) => {
  await p.goto("/shop/zines?utm_source=artist");
  await p.locator("#layouts").getByText("The Photographer").click();
  await expect(p.locator(".price")).toHaveText("₹699");
  await p.getByLabel("Zine title").fill("Street journal");
  await p.getByRole("button", { name: "More pages" }).click();
  await expect(p.locator(".price")).toHaveText("₹798");
  await p.getByText("Start designing").click();
  await expect(p.locator(".drawing canvas").first()).toBeVisible();
  await p.reload();
  await p.getByText(/Review & bag/).click();
  await expect(p.getByText(/Zine · Softcover/).first()).toBeVisible();
  await p.getByLabel(/I reviewed the cover/).check();
  await p.getByText(/Continue to cart/).click();
  await expect(p).toHaveURL(/cart\?utm_source=artist/);
  await expect(p.locator(".basket")).toContainText("28 pages");
  await expect(p.locator(".basket")).toContainText("₹798");
});
for (const width of [390, 820, 1360])
  test("archive compositions " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 890 });
    for (const [name, path] of Object.entries({
      artists: "/discover/artists",
      works: "/discover/works",
      collections: "/discover/collections",
      shop: "/shop",
      zines: "/shop/zines",
      studio: "/neel-verma",
      portfolio: "/stawb",
      printshop: "/shop/prints-and-postcards",
      artistBook: "/neel-verma/books/passes",
    })) {
      await p.goto(path);
      await expect(p.locator("main h1").first()).toBeVisible();
      await p.evaluate(async () => {
        await document.fonts.ready;
        await Promise.all(
          Array.from(document.images)
            .filter(
              (x) =>
                x.getBoundingClientRect().top < innerHeight &&
                x.getBoundingClientRect().width > 0,
            )
            .map((x) => {
              x.loading = "eager";
              return x.decode();
            }),
        );
      });
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBe(width);
      await p.screenshot({ path: "test-results/" + name + width + ".png" });
    }
  });
test("mobile zine PDF survives reload independently of the book upload", async ({
  page: p,
}) => {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  const edge = (158.4 * 72) / 25.4;
  for (let n = 0; n < 28; n++)
    doc.addPage([edge, edge]).drawText("Sample " + (n + 1), { x: 40, y: 90 });
  await p.setViewportSize({ width: 390, height: 820 });
  await p.goto("/photobooks");
  await p.getByRole("button", { name: "Navigation" }).click();
  await p.getByRole("button", { name: "Shop menu" }).click();
  await p.getByRole("navigation").getByText("Zines").click();
  await p.getByText("Upload a PDF").click();
  await p.getByLabel("Choose PDF").setInputFiles({
    name: "Small days.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from(await doc.save()),
  });
  await expect(p.getByText(/28 pages ·/)).toBeVisible();
  await p.reload();
  await expect(p.getByText(/28 pages ·/)).toBeVisible();
  await p.goto("/photobooks/upload");
  await expect(p.locator(".price")).toHaveText("₹1,499");
  await expect(p.getByText(/28 pages ·/)).toHaveCount(0);
  await p.goto("/shop/zines/upload");
  await expect(p.getByText(/28 pages ·/)).toBeVisible();
  await p.getByText(/I confirm the page sequence/).click({ timeout: 5000 });
  await p.getByText("Review PDF").click();
  await expect(p.getByText(/Zine · Softcover/).first()).toBeVisible();
});

for (const width of [390, 1024])
  test("Main menu destinations " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    await p.goto("/?utm_source=menu");
    const header = p.getByRole("banner");
    const nav = header.getByRole("navigation");
    const documents: string[] = [];
    p.on("request", (r) => {
      if (r.resourceType() === "document") documents.push(r.url());
    });
    for (const [group, path] of [
      ["", "/publish"],
      ["", "/club"],
      ["", "/photobooks"],
      ["Shop", "/shop"],
      ["Shop", "/photobooks"],
      ["Shop", "/shop/zines"],
      ["Shop", "/shop/prints-and-postcards"],
      ["Shop", "/shop/travel-accessories"],
      ["Shop", "/shop/collectibles"],
      ["Discover", "/discover/artists"],
      ["Discover", "/discover/works"],
      ["Discover", "/discover/collections"],
      ["Search", "/search"],
    ]) {
      if (group === "Search")
        await header.getByRole("link", { name: "Search" }).click();
      else {
        if (width < 951)
          await header.getByRole("button", { name: "Navigation" }).click();
        if (group) {
          const before = p.url();
          await nav.getByRole("button", { name: group + " menu" }).click();
          await expect(header.locator(".yc-menu")).toBeVisible();
          expect(p.url()).toBe(before);
        }
        await nav
          .locator(
            (group ? ".yc-menu" : "div") +
              '>a[href="' +
              path +
              '?utm_source=menu"]',
          )
          .click({ timeout: 5500 });
      }
      await expect(p).toHaveURL(path + "?utm_source=menu");
      await expect(p.locator("main h1").first()).toBeVisible();
      await expect(p.locator("main")).not.toContainText(
        /Collection unavailable|Off the shelf\./,
      );
      await expect(header.locator(".yc-menu")).toHaveCount(0);
      const heading = await p.locator("main h1").first().elementHandle();
      await p.waitForTimeout(450);
      expect(await heading!.evaluate((el) => el.isConnected), path).toBe(true);
      expect(documents, path).toEqual([]);
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBe(width);
    }
  });
