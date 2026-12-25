import { test, expect } from "@playwright/test";
for (const width of [390, 1360])
  test("drawer and shipping " + width, async ({ page: p }) => {
    await p.setViewportSize({ width, height: 850 });
    const path = "/shop/journals-and-notebooks/field-notebook";
    await p.goto(path);
    await expect(
      p.getByRole("heading", { name: "Field notebook." }),
    ).toBeVisible();
    await p.screenshot({ path: "test-results/journal" + width + ".png" });
    await p.getByRole("button", { name: "Add to cart", exact: true }).click();
    const bag = p.getByRole("dialog", { name: /Your bag/ });
    await expect(bag).toBeVisible();
    await expect(bag).toContainText("₹550 away");
    await p.waitForTimeout(400);
    const bounds = await bag.boundingBox();
    expect(width < 680 ? bounds!.y : bounds!.x).toBeGreaterThan(0);
    await p.screenshot({ path: "test-results/bag" + width + ".png" });
    await bag.getByRole("button", { name: "Increase quantity" }).click();
    await expect(bag).toContainText("₹101 away");
    await bag.getByRole("button", { name: "Add Coast postcard set" }).click();
    await expect(bag).toContainText("Free standard shipping unlocked");
    await expect(bag.getByRole("link", { name: "Checkout" })).toContainText(
      "₹1,197",
    );
    await bag.getByRole("button", { name: "Close bag" }).click();
    await expect(p).toHaveURL(new RegExp(path + "$"));
    await p.getByRole("link", { name: "Bag", exact: true }).click();
    await expect(bag).toContainText("₹1,197");
    await bag
      .locator("article")
      .filter({ hasText: "Coast postcard set" })
      .getByText("Remove")
      .click();
    await expect(bag).toContainText("₹101 away");
    await p.keyboard.press("Escape");
    await expect(bag).not.toBeVisible();
    await p.goto("/cart");
    await expect(bag).toContainText("₹101 away");
    await bag.getByText("Remove").click();
    await expect(bag).toContainText("Your bag is empty");
  });
