import { expect, type APIRequestContext, type Page } from "@playwright/test";
import { randomUUID } from "node:crypto";
import { createBdd, test as base } from "playwright-bdd";

export const apiUrl = "http://127.0.0.1:8280";

/** Демо-аккаунты из apps/api/internal/devseed. */
export const accounts = {
  владелец: "owner@demo.test",
  логист: "logist@demo.test",
  водитель: "+996555000001",
  "владелец другой компании": "other@demo.test",
} as const;
export const demoPassword = "demo-password";

export type World = {
  client: string;
  orderId?: string;
  orderTitle?: string;
  employee?: { name: string; login: string; link?: string; page?: Page };
};

export const test = base.extend<{ world: World }>({
  world: async ({}, use) => {
    const world: World = { client: `Клиент ${randomUUID().slice(0, 8)}` };
    await use(world);
    await world.employee?.page?.context().close();
  },
});

export const { Given, When, Then } = createBdd(test);

export async function apiToken(request: APIRequestContext, login: string) {
  const response = await request.post(`${apiUrl}/api/v1/auth/login`, { data: { login, password: demoPassword } });
  expect(response.status()).toBe(200);
  return (await response.json()).token as string;
}

export async function submitLogin(page: Page, login: string, password: string) {
  await page.getByLabel("Телефон или email").fill(login);
  await page.getByLabel("Пароль", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Войти" }).click();
}
