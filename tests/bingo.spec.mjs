import { expect, test } from "@playwright/test";

const squares = (page) => page.locator("#bingo button");
async function signSquare(page, index, name) {
  await squares(page).nth(index).click();
  await page.getByLabel("Their name").fill(name);
  await page.getByRole("button", { name: "Sign the square" }).click();
}

test("four different people in a row win, and survive a reload", async ({ page }) => {
  await page.goto("/bingo.html");
  await signSquare(page, 0, "Sam");
  await signSquare(page, 1, "Sam");
  await signSquare(page, 2, "sam");
  await expect(page.locator("#signer-error")).toContainText("Find someone new");
  await page.getByLabel("Their name").fill("Lee");
  await page.keyboard.press("Enter");
  await signSquare(page, 3, "<b>Ana</b>");
  await expect(page.locator("#status")).toContainText("Bingo!");
  await expect(page.locator(".is-winning")).toHaveCount(4);
  await page.reload();
  await expect(page.locator("#met-list li")).toHaveCount(3);
  await expect(page.locator("#met-list")).toContainText("<b>Ana</b>");
});

test("the room gets the host's squares on different cards", async ({ page, browser }) => {
  await page.goto("/bingo.html");
  await page.getByText("Host setup").click();
  await page.locator("#own-input").fill("has met Mabel the dog");
  await page.getByRole("button", { name: "Use these squares" }).click();
  await expect(page.locator("#bingo")).toContainText("Mabel");
  const link = "/bingo.html#play=bingo&p=has+met+Mabel+the+dog";
  const cards = [];
  for (let i = 0; i < 2; i += 1) {
    const guest = await (await browser.newContext()).newPage();
    await guest.goto(link);
    await expect(guest.locator("#bingo")).toContainText("Mabel");
    cards.push(await guest.locator("#bingo").textContent());
  }
  expect(cards[0]).not.toBe(cards[1]);
});

test("prints a different paper card for each guest", async ({ page }) => {
  await page.addInitScript(() => (window.print = () => {}));
  await page.goto("/bingo.html");
  await page.getByText("Host setup").click();
  await page.locator("#print-count").fill("3");
  await page.getByRole("button", { name: "Print cards" }).click();
  await expect(page.locator(".paper")).toHaveCount(3);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".paper").first()).toBeVisible();
  await expect(page.locator(".page")).toBeHidden();
});

test("both games keep working with no connection", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await context.setOffline(true);
  await page.goto("/bingo.html");
  await expect(squares(page)).toHaveCount(16);
  await page.goto("/");
  await expect(page.locator("#card-count")).toHaveText("Card 1 of 15");
});

test("the card fits a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/bingo.html");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
