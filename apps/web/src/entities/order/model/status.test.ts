import { countByStatus, routeProgress } from "./status";

describe("routeProgress", () => {
  it("отмечает пройденные и текущий шаги", () => {
    expect(routeProgress("assigned").map((step) => step.state)).toEqual([
      "done",
      "current",
      "todo",
      "todo",
    ]);
  });

  it("доставленная заявка пройдена целиком", () => {
    expect(routeProgress("delivered").every((step) => step.state === "done")).toBe(true);
  });

  it("у отменённой заявки нет шагов", () => {
    expect(routeProgress("cancelled")).toEqual([]);
  });
});

describe("countByStatus", () => {
  it("считает заявки по статусам, включая нулевые", () => {
    expect(countByStatus([{ status: "new" }, { status: "new" }, { status: "delivered" }])).toEqual({
      new: 2,
      assigned: 0,
      in_transit: 0,
      delivered: 1,
      cancelled: 0,
    });
  });
});
