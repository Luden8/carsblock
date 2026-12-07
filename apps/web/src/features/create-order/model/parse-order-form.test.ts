import { parseOrderForm } from "./parse-order-form";

function form(values: Record<string, string>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const valid = {
  clientName: " ОсОО «Автоимпорт» ",
  vehicle: "Toyota Camry",
  vin: "",
  origin: "Дубай",
  destination: "Бишкек",
  amount: "1 250,50",
  currency: "USD",
};

describe("parseOrderForm", () => {
  it("собирает заявку и переводит сумму в минорные единицы", () => {
    expect(parseOrderForm(form(valid))).toEqual({
      ok: true,
      order: {
        clientName: "ОсОО «Автоимпорт»",
        vehicle: "Toyota Camry",
        origin: "Дубай",
        destination: "Бишкек",
        price: { amountMinor: 125050, currency: "USD" },
      },
    });
  });

  it("передаёт номер кузова, если он указан", () => {
    const result = parseOrderForm(form({ ...valid, vin: "gx110-6012345" }));
    expect(result.ok && result.order.vin).toBe("GX110-6012345");
  });

  it("отмечает все пустые обязательные поля", () => {
    const result = parseOrderForm(form({ currency: "USD" }));
    expect(result.ok).toBe(false);
    expect(!result.ok && Object.keys(result.fields).sort()).toEqual([
      "amount",
      "clientName",
      "destination",
      "origin",
      "vehicle",
    ]);
  });

  it.each(["0", "-5", "abc", "10.999", "1e5"])("не принимает сумму %s", (amount) => {
    const result = parseOrderForm(form({ ...valid, amount }));
    expect(!result.ok && result.fields.amount).toBeTruthy();
  });

  it("не принимает неизвестную валюту", () => {
    const result = parseOrderForm(form({ ...valid, currency: "BTC" }));
    expect(!result.ok && result.fields.currency).toBeTruthy();
  });

  it("сохраняет id городов из подсказок", () => {
    const result = parseOrderForm(form({ ...valid, originPlaceId: "292223", destinationPlaceId: "" }));
    expect(result.ok && result.order.originPlaceId).toBe("292223");
    expect(result.ok && "destinationPlaceId" in result.order).toBe(false);
  });

  it("возвращает коды ошибок, а не тексты", () => {
    const result = parseOrderForm(form({ amount: "abc" }));
    expect(!result.ok && result.fields).toMatchObject({ clientName: "required", amount: "invalid", currency: "invalid" });
  });

  it.each([
    ["1,250.50", 125050],
    ["12,000", 1200000],
    ["99.9", 9990],
  ])("понимает английскую запись %s", (amount, minor) => {
    const result = parseOrderForm(form({ ...valid, amount }), "en");
    expect(result.ok && result.order.price.amountMinor).toBe(minor);
  });

  it("в русской записи запятая отделяет копейки, а не тысячи", () => {
    const result = parseOrderForm(form({ ...valid, amount: "1,250" }), "ru");
    expect(!result.ok && result.fields.amount).toBe("invalid");
  });
});
