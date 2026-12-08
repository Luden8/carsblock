import { resolveLocale } from "./config";

describe("resolveLocale", () => {
  it("выбор пользователя важнее языка браузера", () => {
    expect(resolveLocale("ky", "en-US,en;q=0.9")).toBe("ky");
  });

  it("берёт первый поддерживаемый язык браузера по приоритету", () => {
    expect(resolveLocale(undefined, "fr;q=0.9, ky-KG;q=0.8, en;q=0.5")).toBe("ky");
    expect(resolveLocale(undefined, "en;q=0.3, ru;q=0.9")).toBe("ru");
  });

  it("по умолчанию русский, мусор игнорируется", () => {
    expect(resolveLocale("../../etc", null)).toBe("ru");
    expect(resolveLocale(undefined, "de-DE")).toBe("ru");
  });
});
