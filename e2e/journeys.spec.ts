import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";
const click = (p: Page, name: string) =>
  p.getByRole("button", { name, exact: true }).first().click();
test.beforeEach(async ({ page }) => {
  page.on("pageerror", (e) => console.error("Browser error", e.message));
  page.on("dialog", (d) => d.accept());
});
async function project(p: Page) {
  await p.goto("/photobooks?utm_source=instagram");
  await click(p, "Explore templates");
  await p.getByText("The Traveller", { exact: true }).click();
  await p.getByLabel("Book title").fill("Hill days");
  await click(p, "Layflat");
  await expect(p.locator(".price")).toHaveText("₹1,799");
  await expect(p.locator(".count b")).toHaveText("20");
  await click(p, "Softcover");
  await expect(p.locator(".price")).toHaveText("₹999");
  await click(p, "Start designing");
  await expect(p.locator(".drawing canvas").first()).toBeVisible();
}
async function account(p: Page, assisted = false) {
  const form = p.locator("form.access:visible").first();
  if (!assisted)
    await form
      .getByRole("button", { name: /sign up/i })
      .first()
      .click();
  await form.getByLabel("Full name").fill("Fictional Tester");
  await form.getByLabel("Phone number").fill("0000000000");
  await form.getByLabel("Email").fill("test@example.invalid");
  await form.getByLabel("Password", { exact: true }).fill("not-a-real-account");
  await form.getByRole("checkbox").check();
  await form.locator(".btn").click();
}
async function pay(p: Page) {
  await p.getByLabel("State or destination").fill("Goa");
  await click(p, "Add location");
  await p.locator("input[type=checkbox]").check();
  await p.getByText(/Continue to cart/).click();
  await expect(p).toHaveURL(/cart\?utm_source=instagram/);
  await click(p, "Increase quantity");
  await expect(
    p.getByRole("button", { name: "Reduce quantity" }),
  ).toBeEnabled();
  await p.getByText("Checkout", { exact: true }).click();
  await account(p);
  await p.getByLabel("Shipping address").fill("Fictional Street, Delhi 000000");
  await click(p, "Simulate failure");
  await expect(p.locator("form [role=alert]")).toContainText("failed");
  await p.getByText(/Confirm mock payment/).click();
  await expect(p).toHaveURL(/order\/.*utm_source=instagram/);
  await p.getByText("View my bookshelf").click();
  await expect(p.locator(".volume")).toHaveCount(5);
}
test("A and F · book, approval, payment, dispatch and passport", async ({
  page: p,
}) => {
  await project(p);
  await p.screenshot({ path: "test-results/editor.png" });
  await click(p, "Next page");
  await click(p, "Layouts");
  await click(p, "Landscape");
  await click(p, "+ Text");
  await p.getByLabel("Text content").last().fill("The journey");
  await click(p, "Undo");
  await click(p, "Redo");
  await expect(p.getByText("Saved", { exact: true })).toBeVisible();
  await p.reload();
  await click(p, "Next page");
  await click(p, "2 text");
  await expect(p.getByLabel("Text content").last()).toHaveValue("The journey");
  await p.getByText(/Review & bag/).click();
  const dl = p.waitForEvent("download", { timeout: 10000 });
  await click(p, "Prototype PDF");
  const file = await dl;
  expect(file.suggestedFilename()).toBe("prototype.pdf");
  await pay(p);
  await p.goto("/admin");
  await click(p, "Enter mock admin");
  await click(p, "Orders");
  await p.locator("summary").first().click();
  for (const step of [
    "Awaiting production review",
    "Approved for production",
    "Printing",
    "Binding",
    "Quality control",
    "Packed",
    "Dispatched",
  ])
    await click(p, step);
  await p.goto("/account/passport");
  await expect(p.getByText("Goa")).toBeVisible();
});
test("B · mobile generation and checkout", async ({ browser }) => {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  p.on("dialog", (d) => d.accept());
  await project(p);
  await p.screenshot({ path: "test-results/phone.png" });
  await p.locator(".touch").getByText("Photos", { exact: true }).tap();
  await p
    .getByLabel("Upload photographs")
    .setInputFiles(["public/peak.jpg", "public/city.jpg"]);
  await expect(p.getByText(/2 photos saved/)).toBeAttached();
  await click(p, "Surprise Me");
  await click(p, "Build my book");
  await click(p, "Edit this book");
  if (await p.locator("button.touch").isVisible())
    await p.locator("button.touch").click();
  await click(p, "Preview");
  await click(p, "Next");
  await click(p, "Close preview");
  await p.getByLabel("Project title").fill("Roads");
  await p.getByText(/Review & bag/).click();
  await pay(p);
  await p.close();
});
test("C · manual PDF safe correction and checkout", async ({ page: p }) => {
  await p.goto("/photobooks?utm_source=instagram");
  await click(p, "Upload your design");
  const doc = await PDFDocument.create();
  for (let i = 0; i < 33; i++) {
    const page = doc.addPage([400, 400]);
    page.drawText("Test image");
  }
  await p
    .getByLabel("Choose PDF")
    .setInputFiles({
      name: "Album.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from(await doc.save()),
    });
  await expect(p.getByText(/33 pages ·/)).toBeVisible();
  await p.reload();
  await click(p, "Scale proportionally & centre");
  await expect(p.getByText("Corrected", { exact: true })).toBeVisible();
  await p.getByRole("checkbox").last().check();
  await click(p, "Review PDF");
  await pay(p);
});
test("D · assisted enquiry and status", async ({ page: p }) => {
  await p.goto("/photobooks");
  await click(p, "Get it designed");
  await p.getByLabel("Project notes").fill("Fictional rail trip");
  await account(p, true);
  await expect(p.getByText(/Enquiry YC/)).toBeVisible();
  await p.goto("/admin");
  await click(p, "Enter mock admin");
  await click(p, "Assisted design");
  await expect(p.getByText("Fictional rail trip")).toBeVisible();
  await p.getByLabel("Enquiry status").selectOption("Contacted");
  await expect(p.getByLabel("Enquiry status")).toHaveValue("Contacted");
});
test("E · friend shares and owner accepts", async ({ page: p }) => {
  await project(p);
  await click(p, "Friends");
  await account(p);
  await click(p, "Create invite");
  const href = await p.getByText("Open invitation").getAttribute("href");
  const friend = await p.context().newPage();
  await friend.goto(href!);
  await friend.getByLabel("Photographs").setInputFiles("public/year.jpg");
  await click(friend, "Share photographs");
  await expect(friend.getByRole("status")).toContainText("saved");
  await click(p, "Refresh contributions");
  await click(p, "Accept");
  await click(p, "Revoke");
  await friend.reload();
  await expect(friend.getByText(/expired/)).toBeVisible();
  await click(p, "Photos");
  await click(p, "Place year.jpg");
  await expect(p.getByText("Saved", { exact: true })).toBeVisible();
});
