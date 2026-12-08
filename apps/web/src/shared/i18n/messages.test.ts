import en from "./messages/en.json";
import ky from "./messages/ky.json";
import ru from "./messages/ru.json";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Array<[string, string]> {
  return Object.entries(tree).flatMap(([key, value]) =>
    typeof value === "string" ? [[prefix + key, value]] : flatten(value, `${prefix}${key}.`),
  );
}

const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
const base = new Map(flatten(ru));

describe.each([
  ["ky", ky],
  ["en", en],
])("переводы %s", (_, messages) => {
  const entries = flatten(messages as Tree);

  it("содержат те же ключи, что русские", () => {
    expect(entries.map(([key]) => key).sort()).toEqual([...base.keys()].sort());
  });

  it("не пустые и сохраняют подстановки", () => {
    for (const [key, value] of entries) {
      expect(value.trim(), key).not.toBe("");
      expect(placeholders(value), key).toEqual(placeholders(base.get(key) ?? ""));
    }
  });
});

it("в английском нет кириллицы", () => {
  const cyrillic = flatten(en).filter(([key, value]) => /[а-яё]/i.test(value) && !key.startsWith("languages."));
  expect(cyrillic).toEqual([]);
});
