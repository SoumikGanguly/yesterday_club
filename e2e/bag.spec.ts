import { test, expect } from "@playwright/test";
for (const width of [390, 1360])
  test("drawer and shipping " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    const path = "/shop/prints-and-postcards/coast-postcard-set";
    await p.goto(path);
    await expect(
      p.getByRole("heading", { name: "Coast postcard set." }),
    ).toBeVisible();
    await p.screenshot({ path: "test-results/postcards" + width + ".png" });
    await p.getByRole("button", { name: "Add to cart", exact: true }).click();
    const bag = p.getByRole("dialog", { name: /Your bag/ });
    await expect(bag).toBeVisible();
    await expect(bag).toContainText("₹700 away");
    await p.waitForTimeout(400);
    const bounds = await bag.boundingBox();
    expect(width < 680 ? bounds!.y : bounds!.x).toBeGreaterThan(0);
    await p.screenshot({ path: "test-results/bag" + width + ".png" });
    await bag.getByRole("button", { name: "Increase quantity" }).click();
    await expect(bag).toContainText("₹401 away");
    await bag.getByRole("button", { name: "Increase quantity" }).click();
    await expect(bag).toContainText("₹102 away");
    await bag.getByRole("button", { name: "Add Route card" }).click();
    await expect(bag).toContainText("Free standard shipping unlocked");
    await expect(bag.getByRole("link", { name: "Checkout" })).toContainText(
      "₹1,096",
    );
    await bag.getByRole("button", { name: "Close bag" }).click();
    await expect(p).toHaveURL(new RegExp(path + "$"));
    await p.getByRole("link", { name: "Bag", exact: true }).click();
    await expect(bag).toContainText("₹1,096");
    await bag
      .locator("article")
      .filter({ hasText: "Route card" })
      .getByText("Remove")
      .click();
    await expect(bag).toContainText("₹102 away");
    await p.keyboard.press("Escape");
    await expect(bag).not.toBeVisible();
    await p.goto("/cart");
    await expect(bag).toContainText("₹102 away");
    await bag.getByText("Remove").click();
    await expect(bag).toContainText("Your bag is empty");
  });
