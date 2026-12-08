import { expect } from "@playwright/test";
import { accounts, apiToken, apiUrl, Given, Then, When } from "./fixtures";

When("открыта форма новой заявки", async ({ page }) => {
  await page.goto("/orders/new");
});

Given("есть новая заявка", async ({ request, world }) => {
  const token = await apiToken(request, accounts.логист);
  const response = await request.post(`${apiUrl}/api/v1/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      clientName: world.client,
      vehicle: "Lexus GX 470",
      origin: "Алматы",
      destination: "Ош",
      price: { amountMinor: 6_500_000, currency: "KGS" },
    },
  });
  expect(response.status()).toBe(201);
  world.orderId = (await response.json()).id;
});

When("открыта эта заявка", async ({ page, world }) => {
  await page.goto(`/orders/${world.orderId}`);
});

When("назначен водитель {string}", async ({ page }, name: string) => {
  await page.getByLabel("Водитель", { exact: true }).selectOption({ label: name });
  await page.getByRole("button", { name: "Назначить" }).click();
});

When("нажата кнопка {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
  if (name === "Выйти") await expect(page.getByRole("heading", { level: 1, name: "Вход" })).toBeVisible();
});

Then("не видна цена", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Стоимость")).toHaveCount(0);
  await expect(page.getByText("KGS")).toHaveCount(0);
});

When(
  "диспетчер заполняет заявку на {string} из {string} в {string} за {string}",
  async ({ page, world }, vehicle: string, origin: string, destination: string, amount: string) => {
    await page.getByLabel("Клиент").fill(world.client);
    await page.getByLabel("Автомобиль").fill(vehicle);
    await page.getByRole("combobox", { name: "Откуда", exact: true }).fill(origin);
    await page.getByRole("combobox", { name: "Куда", exact: true }).fill(destination);
    await page.getByLabel("Стоимость").fill(amount);
  },
);

When("сохраняет заявку", async ({ page }) => {
  await page.getByRole("button", { name: "Создать заявку" }).click();
});

Then("открыта карточка заявки в статусе {string}", async ({ page }, status: string) => {
  await expect(page.getByRole("heading", { name: /^Заявка CB-\d{5}$/ })).toBeVisible();
  await expect(page.getByRole("main").locator("header").getByText(status, { exact: true })).toBeVisible();
});

Then("заявка есть в списке заявок", async ({ page, world }) => {
  await page.getByRole("link", { name: "Все заявки" }).click();
  // На телефоне это карточка, на десктопе строка таблицы: видим ровно один вариант.
  await expect(page.getByText(world.client).filter({ visible: true })).toHaveCount(1);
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

When("диспетчер дозаполняет и сохраняет заявку", async ({ page, world }) => {
  await page.getByLabel("Клиент").fill(world.client);
  await page.getByLabel("Автомобиль").fill("Toyota Camry");
  await page.getByLabel("Стоимость").fill("1850");
  await page.getByRole("button", { name: "Создать заявку" }).click();
});

Then("у заявки сохранены точки на карте для обоих городов", async ({ page, request }) => {
  const id = new URL(page.url()).pathname.split("/").pop();
  const token = await apiToken(request, accounts.логист);
  const response = await request.get(`${apiUrl}/api/v1/orders/${id}`, { headers: { Authorization: `Bearer ${token}` } });
  const saved = await response.json();
  expect(saved.originPlaceId).toMatch(/^\d+$/);
  expect(saved.destinationPlaceId).toMatch(/^\d+$/);
});

When("выбран язык {string}", async ({ page }, code: string) => {
  const button = page.getByRole("button", { name: new RegExp(`^${code}`) });
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
});

When("сохраняет пустую заявку кнопкой {string}", async ({ page }, name: string) => {
  await page.getByRole("button", { name }).click();
});

Then("после перезагрузки виден заголовок {string}", async ({ page }, title: string) => {
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
});
