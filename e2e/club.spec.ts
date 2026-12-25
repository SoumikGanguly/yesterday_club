import { test, expect, type Page } from "@playwright/test";
const button = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first().click({ timeout: 7000 });
async function join(p: Page, path = "/club") {
  await p.goto(path);
  const f = p.locator("form.access").first();
  await f
    .getByRole("button", { name: /sign up/i })
    .first()
    .click();
  await f.getByLabel("Full name").fill("Example Person");
  await f.getByLabel("Phone number").fill("0000000000");
  await f.getByLabel("Email").fill("example@example.invalid");
  await f.getByLabel("Password", { exact: true }).fill("sample-password");
  await f.getByRole("checkbox").check();
  await f.locator(".btn").click();
  await expect(p.locator(".club-tabs").getByText("My Club")).toBeVisible();
}
async function creator(p: Page) {
  await join(p, "/club/studio");
  await p.getByRole("checkbox").first().check();
  await button(p, "Activate creator mode");
  await p.getByLabel("Username", { exact: true }).fill("test-artist");
  await p.getByLabel("Public display name").fill("Test Artist");
  await p.getByLabel("Theme").selectOption("Darkroom");
  await button(p, "Mobile preview");
  await button(p, "Publish profile");
  await expect(p.getByText("View public profile")).toBeVisible();
}
async function buy(p: Page) {
  await p.getByRole("link", { name: "Checkout" }).click();
  await p.getByLabel("Shipping address").fill("Sample road, Delhi 000000");
  await p.getByText(/Confirm mock payment/).click();
  await expect(p.getByText("A place on your shelf.")).toBeVisible();
}
test("Club public desktop and phone, credit and navigation", async ({
  page: p,
}) => {
  for (const width of [1360, 390]) {
    await p.setViewportSize({ width, height: 880 });
    for (const [name, path] of [
      ["home", "/"],
      ["discover", "/discover"],
      ["artist", "/stawb"],
      ["change", "/stawb/gallery/change"],
      ["print", "/ari-roy/prints/still-blue"],
    ]) {
      await p.goto(path);
      await expect(p.locator("main h1,main h2").first()).toBeVisible();
      await p.waitForTimeout(400);
      await p.screenshot({ path: "test-results/" + name + width + ".png" });
      expect(
        await p.evaluate(() => document.documentElement.scrollWidth),
        path,
      ).toBe(width);
      if (name === "change")
        await expect(p.getByText(/Original series/)).toBeVisible();
    }
  }
  await button(p, "Navigation");
  await p.getByRole("navigation").getByText("Make a book").click();
  await expect(p).toHaveURL(/photobooks/);
});
test("C D J K · creator, private story, publish and withdraw", async ({
  page: p,
}) => {
  await creator(p);
  await p.goto("/test-artist");
  await expect(p.locator(".darkroom")).toBeVisible();
  await p.goto("/club/stories");
  await button(p, "New story");
  await p.waitForURL(/stories\//);
  await p.getByLabel("Title", { exact: true }).fill("A quiet afternoon");
  await button(p, "+ Paragraph");
  await p.getByLabel("Paragraph").fill("Afternoon light");
  await button(p, "Preview");
  await expect(p.getByText("Afternoon light")).toBeVisible();
  await button(p, "Publish story");
  const url = await p.getByText("View public page").getAttribute("href");
  await p.getByText("View public page").click();
  await expect(p.getByText("Afternoon light")).toBeVisible();
  await p.goto("/club/stories");
  await p.getByText("A quiet afternoon").click();
  await button(p, "Unpublish");
  await expect(p.getByText("Private again")).toBeVisible();
  await p.goto(url!);
  await expect(p.getByText(/private or unavailable/)).toBeVisible();
});
test("B · traveller to editable book", async ({ page: p }) => {
  await join(p, "/club/travels");
  await button(p, "New trip");
  await p.waitForURL(/travels\//);
  await p.getByLabel("Title", { exact: true }).fill("The hills");
  await p.getByLabel("Confirmed destinations").fill("Goa");
  await p
    .getByLabel("Add photographs")
    .setInputFiles(["public/peak.jpg", "public/sea.jpg"]);
  await expect(p.getByText("Use as cover").first()).toBeVisible();
  await button(p, "Surprise Me");
  await expect(p.locator(".drawing canvas").first()).toBeVisible();
});
test("F · print published, purchased and credited", async ({ page: p }) => {
  await creator(p);
  await p.goto("/club/studio/gallery");
  await button(p, "New gallery");
  await p.waitForURL(/gallery\//);
  await p.getByLabel("Title", { exact: true }).fill("After rain");
  await p.getByLabel("Add photographs").setInputFiles("public/us.jpg");
  await expect(p.getByText("Use as cover").first()).toBeVisible();
  await button(p, "Publish gallery");
  await expect(p.getByText("View public page")).toBeVisible();
  await p.goto("/club/studio/prints");
  await p.getByLabel("Artwork", { exact: true }).setInputFiles("public/us.jpg");
  await p.getByLabel("Title", { exact: true }).fill("Fictional Peaks");
  await p
    .getByRole("combobox", { name: "Gallery", exact: true })
    .selectOption({ label: "After rain" });
  await p.getByLabel(/I have rights/).check();
  await button(p, "Publish print");
  await expect(p.getByText(/Fictional Peaks/).first()).toBeVisible();
  await p.goto("/test-artist/gallery");
  await p.getByText("After rain", { exact: true }).click();
  await p.getByText("Fictional Peaks").click();
  await button(p, "Add to cart");
  await buy(p);
  await p.goto("/club/studio/earnings");
  await expect(p.getByText("Fictional Peaks", { exact: false })).toBeVisible();
});
test("G H · collector, shop and print checkout", async ({ page: p }) => {
  await join(p);
  for (const path of [
    "/neel-verma/books/passes",
    "/ari-roy/prints/still-blue",
    "/shop/collectibles/sunrise-sticker",
  ]) {
    await p.goto(path);
    await button(p, "Add to cart");
    await p.waitForURL(/cart/);
  }
  await expect(p.locator(".basket article")).toHaveCount(3);
  await buy(p);
  await p.goto("/club/bookshelf");
  await expect(
    p.getByRole("heading", { name: "Passes", exact: true }),
  ).toBeVisible();
  await p.getByText("Artist & edition").click();
  await expect(p).toHaveURL(/passes/);
});
test("E I L · approved publication, mixed bag, production and settlement", async ({
  page: p,
}) => {
  await creator(p);
  await p.goto("/photobooks/templates/traveller");
  await p.getByLabel("Book title").fill("Places in May");
  await button(p, "Start designing");
  await p.getByText(/Review & bag/).click();
  await p.getByLabel(/I reviewed the cover/).check();
  await p.getByText(/Continue to cart/).click();
  await p.waitForURL(/cart/);
  await p.goto("/club/studio/books");
  await p.getByLabel(/I have rights/).check();
  await button(p, "Request mock proof");
  for (const stage of ["Simulate proof", "Approve proof", "Publish book"])
    await button(p, stage);
  await expect(
    p.getByRole("button", { name: "Pause", exact: true }),
  ).toBeVisible();
  await p.goto("/discover/books");
  await p.getByText("Places in May", { exact: true }).click();
  await button(p, "Add to cart");
  await p.waitForURL(/cart/);
  for (const path of [
    "/ari-roy/prints/still-blue",
    "/shop/collectibles/sunrise-sticker",
  ]) {
    await p.goto(path);
    await button(p, "Add to cart");
    await p.waitForURL(/cart/);
  }
  await expect(p.locator(".basket article")).toHaveCount(4);
  await buy(p);
  await p.goto("/admin");
  await button(p, "Enter mock admin");
  await button(p, "Orders");
  await p.locator("summary").first().click();
  for (const name of [
    "Awaiting production review",
    "Approved for production",
    "Printing",
    "Binding",
    "Quality control",
    "Packed",
    "Dispatched",
  ])
    await button(p, name);
  await button(p, "Publishing");
  await button(p, "Processing");
  await button(p, "Paid");
  await p.goto("/club/studio/earnings");
  await expect(p.getByText(/Dispatched/).first()).toBeVisible();
  await p.goto("/club/bookshelf");
  await expect(p.getByText("Artist & edition")).toBeVisible();
  p.on("dialog", (d) => d.accept());
  await button(p, "Share cover");
  await expect(p.getByText("Public shelf updated")).toBeVisible();
  await p.screenshot({ path: "test-results/member.png" });
  await p.goto("/test-artist/bookshelf");
  await expect(p.getByText("Places in May")).toBeVisible();
});

test("Mobile menu, everyday books and Club tour", async ({ page: p }) => {
  await p.setViewportSize({ width: 390, height: 840 });
  await p.goto("/");
  const menu = p.getByRole("button", { name: "Navigation" });
  await menu.click();
  await button(p, "Discover menu");
  await expect(
    p.getByRole("navigation").getByText(/By collections/i),
  ).toBeVisible();
  await p.screenshot({ path: "test-results/menu390.png" });
  await p.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await p.getByText("Absolutely nothing special").click();
  await expect(p.locator("#create")).toBeInViewport();
  for (const width of [1360, 390]) {
    await p.setViewportSize({ width, height: 840 });
    await p.goto("/club");
    await expect(p.getByText("Sign in or join")).toBeVisible();
    await p
      .locator(".member-intro img")
      .evaluate((e: HTMLImageElement) => e.decode());
    await p.screenshot({ path: "test-results/club" + width + ".png" });
    await button(p, "Passport");
    await expect(p.getByText("Goa · Sample sticker")).toBeVisible();
    await p.getByText("Sign in or join").click();
    await expect(p.locator("form.access")).toBeInViewport();
  }
  await join(p);
  await expect(p.locator(".club-shortcuts")).toContainText(
    "0 destination stickers",
  );
  await p.screenshot({ path: "test-results/dashboard390.png" });
  await p.locator(".club-shortcuts").getByText("Passport").click();
  await expect(p).toHaveURL(/club\/passport/);
  expect(await p.evaluate(() => document.documentElement.scrollWidth)).toBe(
    390,
  );
});

test("Members can open every Club menu destination", async ({ page: p }) => {
  await join(p);
  for (const width of [390, 1280]) {
    await p.setViewportSize({ width, height: 840 });
    for (const path of [
      "bookshelf",
      "projects",
      "travels",
      "stories",
      "saved",
      "orders",
      "studio",
      "settings",
      "passport",
      "",
    ]) {
      if (width === 390) await button(p, "Navigation");
      await button(p, "The Club menu");
      const target = path ? "/club/" + path : "/club";
      await p
        .locator('.mast .yc-menu a[href="' + target + '"]')
        .click({ timeout: 5000 });
      await expect(p).toHaveURL(target);
      await expect(p.locator(".club-tabs")).toBeVisible();
      await expect(p.locator("main h1,main h2").first()).toBeVisible();
    }
    if (width === 390) {
      await p.getByLabel("Club section").selectOption("passport");
      await expect(p).toHaveURL("/club/passport");
    }
  }
});
