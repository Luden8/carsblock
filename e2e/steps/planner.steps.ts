import { expect, type Page } from "@playwright/test";
import { Then, When } from "./fixtures";

const variants = (page: Page) => page.getByRole("region", { name: "Варианты маршрута" });
const variant = (page: Page, name: string) => variants(page).getByRole("listitem", { name });

Then("вариант маршрута {string} помечен {string}", async ({ page }, name: string, mark: string) => {
  await expect(variant(page, name).getByText(mark, { exact: true })).toBeVisible();
});

When("в бюджет берётся вариант {string}", async ({ page }, name: string) => {
  await variant(page, name).getByRole("button", { name: "Взять в бюджет" }).click();
});

When(
  "в планировщике выбрано направление {string} → {string} и цена {string} USD",
  async ({ page }, from: string, to: string, price: string) => {
    await page.getByLabel("Откуда").selectOption({ label: from });
    await page.getByLabel("Куда", { exact: true }).selectOption({ label: to });
    await page.getByLabel("Цена клиенту").fill(price);
    await page.getByRole("button", { name: "Сравнить" }).click();
  },
);

Then("в планировщике {int} варианта с расходами, сроком и прибылью", async ({ page }, count: number) => {
  // Только карточки вариантов: участки пути внутри них тоже список.
  const items = variants(page).getByRole("listitem").filter({ has: page.getByRole("heading", { level: 3 }) });
  await expect(items).toHaveCount(count);
  for (const item of await items.all()) {
    await expect(item).toContainText(/Расходы.*\d.*USD/);
    await expect(item).toContainText(/Срок.*\d/);
    await expect(item).toContainText(/Прибыль.*\d.*USD/);
  }
});

Then("открылся список заявок", async ({ page }) => {
  await expect(page).toHaveURL(/\/orders$/);
});
