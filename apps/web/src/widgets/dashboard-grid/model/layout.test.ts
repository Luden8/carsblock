import { visibleWidgets } from "./layout";

const available = ["summary", "unassigned", "map"] as const;

describe("visibleWidgets", () => {
  it("shows everything until the person arranges the page", () => {
    expect(visibleWidgets([...available], null)).toEqual(available);
  });

  it("keeps the saved order and leaves hidden widgets out", () => {
    expect(visibleWidgets([...available], ["map", "summary"])).toEqual(["map", "summary"]);
  });

  it("drops widgets the person lost the right to see", () => {
    expect(visibleWidgets(["summary"], ["revenue", "summary"])).toEqual(["summary"]);
  });

  it("allows hiding all widgets", () => {
    expect(visibleWidgets([...available], [])).toEqual([]);
  });
});
