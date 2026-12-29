import { expect, test } from "@playwright/test";

const card = (page) => page.locator("#card-text");

test("plays a whole deck without repeating a question", async ({ page }) => {
  await page.goto("/");
  const seen = new Set();
  for (let i = 0; i < 15; i += 1) {
    await expect(page.locator("#card-count")).toHaveText(`Card ${i + 1} of 15`);
    seen.add(await card(page).textContent());
    await page.locator("#next").click();
  }
  expect(seen.size).toBe(15);
  await expect(page.locator("#card-count")).toHaveText("Deck finished");
  await page.locator("#next").click();
  await expect(page.locator("#card-count")).toHaveText("Card 1 of 15");
});

test("a reload keeps your place", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Quick Fire" }).click();
  await page.locator("#next").click();
  const text = await card(page).textContent();
  await page.reload();
  await expect(page.locator("#card-count")).toHaveText("Card 2 of 12");
  await expect(card(page)).toHaveText(text);
});

test("your own questions show as plain text and travel in a link", async ({ page, browser }) => {
  await page.goto("/");
  await page.getByText("Add your own questions").click();
  await page.locator("#custom-input").fill("Tea or <img src=x onerror=alert(1)>?");
  await page.getByRole("button", { name: "Add questions" }).click();
  await page.getByRole("button", { name: "Your Questions" }).click();
  await expect(card(page)).toHaveText("Tea or <img src=x onerror=alert(1)>?");
  await expect(page.locator("main img")).toHaveCount(0);

  const friend = await (await browser.newContext()).newPage();
  await friend.goto(`${page.url().split("#")[0]}#deck=custom&q=Shared+one%3F`);
  await expect(card(friend)).toHaveText("Shared one?");
});

test("opening someone's link leaves your own questions alone", async ({ page }) => {
  await page.goto("/");
  await page.getByText("Add your own questions").click();
  await page.locator("#custom-input").fill("Mine?");
  await page.getByRole("button", { name: "Add questions" }).click();
  await page.goto("/?from=friend#deck=custom&q=Theirs%3F");
  await expect(card(page)).toHaveText("Theirs?");
  await page.goto("/");
  await page.getByRole("button", { name: "Your Questions" }).click();
  await expect(card(page)).toHaveText("Mine?");
});

test("space draws a card and the timer counts down", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Space");
  await expect(page.locator("#card-count")).toHaveText("Card 2 of 15");
  await page.locator("#timer").click();
  await expect(page.locator("#timer")).toHaveText(/5\ds left/);
  await page.locator("#next").click();
  await expect(page.locator("#timer")).toHaveText("Start 60-second turn");
});

test("fits a small phone", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto("/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
