import { expect, type Page } from "@playwright/test";
import { accounts, apiToken, apiUrl, Given, Then, When } from "./fixtures";

// ---------- права ролей
Given("в этой компании есть заявка", async ({ request, world }) => {
  const token = await apiToken(request, accounts["владелец другой компании"]);
  const response = await request.post(`${apiUrl}/api/v1/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      clientName: world.client,
      vehicle: "Kia K5",
      origin: "Поти",
      destination: "Алматы",
      price: { amountMinor: 100_000, currency: "USD" },
    },
  });
  expect(response.status()).toBe(201);
  world.orderId = (await response.json()).id;
});

async function setDriverPermission(page: Page, permission: string, on: boolean) {
  await page.goto("/team/roles");
  const card = page.getByRole("form", { name: "Водитель" });
  await card.getByRole("checkbox", { name: permission }).setChecked(on);
  await card.getByRole("button", { name: "Сохранить" }).click();
  await expect(card.getByRole("status")).toHaveText("Сохранено");
}

When(/^владелец (включает|выключает) водителю право "(.+)"$/, async ({ page }, verb: string, permission: string) => {
  await setDriverPermission(page, permission, verb === "включает");
});

Then(/^сотрудник (видит|не видит) эту заявку$/, async ({ world }, verb: string) => {
  const page = world.employee!.page!;
  await page.goto(`/orders/${world.orderId}`);
  const title = verb === "видит" ? /^Заявка CB-\d{5}$/ : "Страница не найдена";
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

// ---------- обзор
const widgetTitles = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 });

When("сотрудник открывает обзор", async ({ world }) => {
  await world.employee!.page!.goto("/dashboard");
});

Then("первый виджет {string}", async ({ world }, title: string) => {
  await expect(widgetTitles(world.employee!.page!).first()).toHaveText(title);
});

When("сотрудник переносит виджет {string} на позицию ниже", async ({ world }, title: string) => {
  const page = world.employee!.page!;
  await page.getByRole("button", { name: "Настроить" }).click();
  const handle = page.getByRole("button", { name: `Переместить: ${title}` });
  // Каждое нажатие ждёт, что услышал бы человек со скринридером, иначе стрелка обгоняет захват.
  const announced = (position: string) =>
    expect(page.getByRole("status").filter({ hasText: new RegExp(`${title}: позиция ${position}`) })).toBeAttached();
  await handle.focus();
  await page.keyboard.press("Space");
  await expect(handle).toHaveAttribute("aria-pressed", "true");
  await announced("1");
  // dnd-kit начинает слушать стрелки через setTimeout: наш таймер встаёт в очередь после него.
  await page.evaluate(() => new Promise((done) => setTimeout(done)));
  await page.keyboard.press("ArrowDown");
  await announced("[2-9]");
  await page.keyboard.press("Space");
  await expect(widgetTitles(page).first()).not.toHaveText(title);
});

When("сотрудник скрывает виджет {string}", async ({ world }, title: string) => {
  await world.employee!.page!.getByRole("button", { name: `Скрыть: ${title}` }).click();
});

When("сотрудник сохраняет раскладку", async ({ world }) => {
  const page = world.employee!.page!;
  await page.getByRole("button", { name: "Готово" }).click();
  await expect(page.getByRole("button", { name: "Настроить" })).toBeVisible();
});

Then(
  "после перезагрузки первый виджет {string} и нет виджета {string}",
  async ({ world }, first: string, hidden: string) => {
    const page = world.employee!.page!;
    await page.reload();
    await expect(widgetTitles(page).first()).toHaveText(first);
    await expect(page.getByRole("heading", { level: 2, name: hidden, exact: true })).toHaveCount(0);
  },
);

// ---------- карта
Given("есть новая заявка с городами из справочника", async ({ request, world }) => {
  const token = await apiToken(request, accounts.логист);
  const response = await request.post(`${apiUrl}/api/v1/orders`, {
    headers: { Authorization: `Bearer ${token}` },
    data: {
      clientName: world.client,
      vehicle: "Lexus GX 470",
      origin: "Алматы",
      originPlaceId: "1526384",
      destination: "Ош",
      destinationPlaceId: "1527534",
      price: { amountMinor: 6_500_000, currency: "KGS" },
    },
  });
  expect(response.status()).toBe(201);
  const created = await response.json();
  world.orderId = created.id;
  world.orderTitle = `CB-${String(created.number).padStart(5, "0")}`;
});

Then("этот маршрут есть на карте", async ({ page, world }) => {
  await expect(page.getByRole("list", { name: "Маршруты" }).getByText(world.orderTitle!)).toBeVisible();
  await expect(page.locator(".leaflet-overlay-pane path").first()).toBeAttached();
});

Then("этого маршрута на карте нет", async ({ page, world }) => {
  await expect(page.getByRole("heading", { level: 1, name: "Карта" })).toBeVisible();
  await expect(page.getByText(world.orderTitle!)).toHaveCount(0);
});
