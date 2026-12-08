import { expect } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { accounts, demoPassword, Given, submitLogin, Then, When } from "./fixtures";

Given(/^вошёл (владелец другой компании|владелец|логист|водитель)$/, async ({ page }, who: keyof typeof accounts) => {
  await page.goto("/login");
  await submitLogin(page, accounts[who], demoPassword);
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
});

When("открыта страница {string}", async ({ page }, path: string) => {
  await page.goto(path);
});

When("вводится логин {string} и пароль {string}", async ({ page }, login: string, password: string) => {
  // Случайная часть, чтобы параллельные прогоны не упирались в общий лимит попыток.
  await submitLogin(page, login.replace("%rand", randomUUID().slice(0, 8)), password);
});

When("приглашён сотрудник с ролью {string}", async ({ page, world }, role: string) => {
  const id = randomUUID().slice(0, 8);
  world.employee = { name: `Сотрудник ${id}`, login: `e2e-${id}@demo.test` };
  await page.getByLabel("Имя").fill(world.employee.name);
  await page.getByLabel("Телефон или email").fill(world.employee.login);
  await page.getByLabel("Роль", { exact: true }).selectOption({ label: role });
  await page.getByRole("button", { name: "Пригласить" }).click();
  world.employee.link = await page.getByLabel("Ссылка для входа").inputValue();
});

When("сотрудник открывает ссылку и задаёт пароль {string}", async ({ browser, world }, password: string) => {
  const employee = world.employee!;
  const page = await (await browser.newContext({ locale: "ru-RU" })).newPage();
  employee.page = page;
  await page.goto(employee.link!);
  await page.getByLabel("Новый пароль").fill(password);
  await page.getByRole("button", { name: "Сохранить и войти" }).click();
  await expect(page.getByRole("button", { name: "Выйти" })).toBeVisible();
});

When("владелец отключает этого сотрудника", async ({ page, world }) => {
  await page.reload();
  const row = page.getByRole("listitem").filter({ hasText: world.employee!.login });
  await row.getByRole("button", { name: "Отключить" }).click();
  await expect(row.getByText("Отключён")).toBeVisible();
});

Then("сотрудник при следующем переходе попадает на вход", async ({ world }) => {
  const page = world.employee!.page!;
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Вход" })).toBeVisible();
});

// Заголовок первого экземпляра: сценарии ниже используют страницу владельца.
Then("виден заголовок {string}", async ({ page, world }, title: string) => {
  const target = world.employee?.page ?? page;
  await expect(target.getByRole("heading", { level: 1, name: title })).toBeVisible();
});

Then("виден текст {string}", async ({ page }, text: string) => {
  await expect(page.getByText(text)).toBeVisible();
});

Then("поля входа не шире {int} пикселей", async ({ page }, max: number) => {
  const box = (await page.getByLabel("Телефон или email").boundingBox())!;
  expect(box.width).toBeLessThanOrEqual(max);
});

When("набран пароль {string}", async ({ page }, password: string) => {
  await page.getByLabel("Пароль", { exact: true }).fill(password);
});

Then("пароль {string} виден", async ({ page }, password: string) => {
  const field = page.getByLabel("Пароль", { exact: true });
  await expect(field).toHaveValue(password);
  await expect(field).toHaveAttribute("type", "text");
});
