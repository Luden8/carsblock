import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

/** Считаем запуски View Transitions: сам кадр анимации тесту не поймать. */
async function watchTransitions(page: Page) {
  await page.evaluate(() => {
    const target = window as unknown as { transitions: number };
    target.transitions = 0;
    const start = document.startViewTransition.bind(document);
    document.startViewTransition = ((options: ViewTransitionUpdateCallback) => {
      target.transitions += 1;
      return start(options);
    }) as typeof document.startViewTransition;
  });
}

When("по меню открыт раздел {string}", async ({ page }, name: string) => {
  const link = page.getByRole("navigation", { name: "Разделы" }).getByRole("link", { name });
  await expect(link).toBeVisible();
  await page.waitForLoadState("networkidle");
  await watchTransitions(page);
  await link.click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
});

When("открыт редактор бюджета", async ({ page }) => {
  const button = page.getByRole("region", { name: "Бюджет" }).getByRole("button", { name: "Изменить бюджет" });
  await page.waitForLoadState("networkidle");
  await watchTransitions(page);
  await button.click();
});

Then("переход был анимирован", async ({ page }) => {
  await expect.poll(() => page.evaluate(() => (window as unknown as { transitions: number }).transitions)).toBeGreaterThan(0);
});
