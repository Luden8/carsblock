import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createBdd, test as base } from "playwright-bdd";

const apiUrl = "http://127.0.0.1:8280";
// Тот же тенант, что у web по умолчанию.
const ownTenant = "00000000-0000-4000-8000-000000000001";

export const test = base.extend<{ order: { client: string; id?: string } }>({
  order: async ({}, use) => {
    await use({ client: `Клиент ${randomUUID().slice(0, 8)}` });
  },
});

const { Given, When, Then } = createBdd(test);

Given("открыта форма новой заявки", async ({ page }) => {
  await page.goto("/orders/new");
});

Given("есть новая заявка", async ({ page, request, order }) => {
  const response = await request.post(`${apiUrl}/api/v1/orders`, {
    headers: { "X-Tenant-ID": ownTenant },
    data: {
      clientName: order.client,
      vehicle: "Lexus GX 470",
      origin: "Алматы",
      destination: "Ош",
      price: { amountMinor: 6_500_000, currency: "KGS" },
    },
  });
  expect(response.status()).toBe(201);
  order.id = (await response.json()).id;
  await page.goto(`/orders/${order.id}`);
});

When(
  "диспетчер заполняет заявку на {string} из {string} в {string} за {string}",
  async ({ page, order }, vehicle: string, origin: string, destination: string, amount: string) => {
    await page.getByLabel("Клиент").fill(order.client);
    await page.getByLabel("Автомобиль").fill(vehicle);
    await page.getByRole("combobox", { name: "Откуда", exact: true }).fill(origin);
    await page.getByRole("combobox", { name: "Куда", exact: true }).fill(destination);
    await page.getByLabel("Стоимость").fill(amount);
  },
);

When("сохраняет заявку", async ({ page }) => {
  await page.getByRole("button", { name: "Создать заявку" }).click();
});

When("диспетчер нажимает {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
});

Then("открыта карточка заявки в статусе {string}", async ({ page }, status: string) => {
  await expect(page.getByRole("heading", { name: /^Заявка CB-\d{5}$/ })).toBeVisible();
  await expect(page.getByRole("main").locator("header").getByText(status, { exact: true })).toBeVisible();
});

Then("заявка есть в списке заявок", async ({ page, order }) => {
  await page.getByRole("link", { name: "Все заявки" }).click();
  // На телефоне это карточка, на десктопе строка таблицы: видим ровно один вариант.
  await expect(page.getByText(order.client).filter({ visible: true })).toHaveCount(1);
});

Then("видна ошибка {string}", async ({ page }, message: string) => {
  await expect(page.getByText(message)).toBeVisible();
});

Then("нет кнопки {string}", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name })).toHaveCount(0);
});

Then("страница не прокручивается вбок", async ({ page }) => {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

Then("другая компания не может открыть эту заявку", async ({ request, order }) => {
  const response = await request.get(`${apiUrl}/api/v1/orders/${order.id}`, {
    headers: { "X-Tenant-ID": "00000000-0000-4000-8000-000000000002" },
  });
  expect(response.status()).toBe(404);
});

When(
  "диспетчер набирает {string} в поле {string} и выбирает {string}",
  async ({ page }, query: string, field: string, city: string) => {
    await page.getByRole("combobox", { name: field, exact: true }).pressSequentially(query);
    await page.getByRole("option", { name: new RegExp(`^${city}`) }).first().click();
  },
);

Then("в поле {string} стоит {string}", async ({ page }, field: string, value: string) => {
  await expect(page.getByRole("combobox", { name: field, exact: true })).toHaveValue(value);
});

When("диспетчер дозаполняет и сохраняет заявку", async ({ page, order }) => {
  await page.getByLabel("Клиент").fill(order.client);
  await page.getByLabel("Автомобиль").fill("Toyota Camry");
  await page.getByLabel("Стоимость").fill("1850");
  await page.getByRole("button", { name: "Создать заявку" }).click();
});

Then("у заявки сохранены точки на карте для обоих городов", async ({ page, request }) => {
  const id = new URL(page.url()).pathname.split("/").pop();
  const response = await request.get(`${apiUrl}/api/v1/orders/${id}`, { headers: { "X-Tenant-ID": ownTenant } });
  const saved = await response.json();
  expect(saved.originPlaceId).toMatch(/^\d+$/);
  expect(saved.destinationPlaceId).toMatch(/^\d+$/);
});

When("выбран язык {string}", async ({ page }, code: string) => {
  const button = page.getByRole("button", { name: new RegExp(`^${code}`) });
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
});

Then("виден заголовок {string}", async ({ page }, title: string) => {
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

When("сохраняет пустую заявку кнопкой {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
});

Then("после перезагрузки виден заголовок {string}", async ({ page }, title: string) => {
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});
