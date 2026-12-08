import { parseBudgetForm } from "./parse-budget-form";

function form(entries: Array<[string, string]>) {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
}

const line: Array<[string, string]> = [
  ["lineKey", "a"],
  ["line.a.kind", "border"],
  ["line.a.title", " Граница "],
  ["line.a.amount", "120,50"],
  ["line.a.currency", "USD"],
];

describe("parseBudgetForm", () => {
  it("собирает машину и статьи", () => {
    const result = parseBudgetForm(
      form([
        ["value", "20 000"],
        ["valueCurrency", "USD"],
        ["engineCc", "2500"],
        ["year", "2018"],
        ["month", ""],
        ["duty", ""],
        ...line,
        ["line.a.byClient", "on"],
      ]),
      "ru",
    );

    expect(result).toEqual({
      ok: true,
      plan: {
        vehicle: { value: { amountMinor: 2_000_000, currency: "USD" }, engineCc: 2500, year: 2018 },
        lines: [{ kind: "border", title: "Граница", amount: { amountMinor: 12_050, currency: "USD" }, byClient: true }],
        dutyByUs: false,
      },
    });
  });

  it("принимает пустую форму и пошлину вручную", () => {
    const result = parseBudgetForm(form([["duty", "500"], ["dutyCurrency", "EUR"], ["dutyByUs", "on"], ["electric", "on"]]), "en");

    expect(result).toEqual({
      ok: true,
      plan: { vehicle: { electric: true }, lines: [], dutyOverride: { amountMinor: 50_000, currency: "EUR" }, dutyByUs: true },
    });
  });

  it("называет поля с ошибками", () => {
    const result = parseBudgetForm(
      form([
        ["value", "много"],
        ["engineCc", "2.5"],
        ["year", "18"],
        ["lineKey", "a"],
        ["line.a.title", ""],
        ["line.a.amount", "0"],
        ["line.a.currency", "BTC"],
        ["line.a.kind", "border"],
      ]),
      "ru",
    );

    expect(result).toEqual({ ok: false, invalid: ["value", "engineCc", "year", "line.a.title", "line.a.amount", "line.a.currency"] });
  });
});

describe("участки пути", () => {
  it("сохраняют способ, страну и дни", () => {
    const result = parseBudgetForm(
      form([...line, ["line.a.mode", "ferry"], ["line.a.country", "KZ"], ["line.a.days", "4"]]),
      "ru",
    );

    expect(result.ok && result.plan.lines[0]).toMatchObject({ mode: "ferry", country: "KZ", days: 4 });
  });

  it("не принимают дробные и слишком большие дни", () => {
    for (const days of ["1,5", "400", "-1"]) {
      expect(parseBudgetForm(form([...line, ["line.a.days", days]]), "ru")).toEqual({ ok: false, invalid: ["line.a.days"] });
    }
  });
});
