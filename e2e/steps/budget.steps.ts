import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { accounts, apiToken, apiUrl, Given, Then, When, type World } from "./fixtures";

async function createDubaiOrder(request: APIRequestContext, world: World, login: string) {
  const token = await apiToken(request, login);
  const response = await request.post(`${apiUrl}/api/v1/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      clientName: world.client,
      vehicle: "Toyota Camry 2018",
      origin: "Дубай",
      originPlaceId: "292223",
      destination: "Бишкек",
      destinationPlaceId: "1528675",
      price: { amountMinor: 300_000, currency: "USD" },
    },
  });
  expect(response.status()).toBe(201);
  world.orderId = (await response.json()).id;
}

Given("есть новая заявка из Дубая в Бишкек", async ({ request, world }) => {
  await createDubaiOrder(request, world, accounts.логист);
});

When("в этой компании есть заявка из Дубая в Бишкек", async ({ request, world }) => {
  await createDubaiOrder(request, world, accounts["владелец другой компании"]);
});

const budget = (page: Page) => page.getByRole("region", { name: "Бюджет" });

Then("в бюджете есть статья {string}", async ({ page }, title: string) => {
  await expect(budget(page).getByRole("listitem").filter({ hasText: title })).toBeVisible();
});

When(
  "в бюджете указана машина: стоимость {string}, объём {string}, год {string}",
  async ({ page }, value: string, volume: string, year: string) => {
    const card = budget(page);
    await card.getByRole("button", { name: "Изменить бюджет" }).click();
    await card.getByLabel("Стоимость машины").fill(value);
    await card.getByLabel("Объём двигателя, см³").fill(volume);
    await card.getByLabel("Год выпуска").fill(year);
    await card.getByRole("button", { name: "Сохранить бюджет" }).click();
    await expect(card.getByRole("button", { name: "Изменить бюджет" })).toBeVisible();
  },
);

Then("пошлина в бюджете {string}", async ({ page }, amount: string) => {
  await expect(budget(page).getByRole("listitem").filter({ hasText: "Таможенная пошлина" })).toContainText(amount);
});

Then("в бюджете посчитана прибыль", async ({ page }) => {
  await expect(budget(page).getByRole("group", { name: "Прибыль" })).toContainText(/\d.*USD/);
});

Then("водитель открывает эту заявку и не видит бюджет", async ({ page, world }) => {
  await page.getByRole("button", { name: "Выйти" }).filter({ visible: true }).click();
  await page.getByLabel("Телефон или email").fill(accounts.водитель);
  await page.getByLabel("Пароль", { exact: true }).fill("demo-password");
  await page.getByRole("button", { name: "Войти" }).click();
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
  await page.goto(`/orders/${world.orderId}`);
  await expect(page.getByRole("heading", { level: 1, name: /^Заявка CB-/ })).toBeVisible();
  await expect(budget(page)).toHaveCount(0);
});

When(
  "владелец добавляет тариф {string} → {string} со статьёй {string} за {string} USD",
  async ({ page }, from: string, to: string, title: string, amount: string) => {
    const form = page.getByRole("form", { name: "Новый тариф" });
    await form.getByLabel("Откуда").selectOption({ label: from });
    await form.getByLabel("Куда", { exact: true }).selectOption({ label: to });
    await form.getByLabel("Название статьи").fill(title);
    await form.getByLabel("Сумма").fill(amount);
    await form.getByRole("button", { name: "Сохранить тариф" }).click();
    await expect(page.getByRole("region", { name: `${from} → ${to}` })).toBeVisible();
  },
);
