import { nearestEdge } from "./collision";

const box = (left: number, top: number, width: number, height: number) => ({
  left,
  top,
  width,
  height,
  right: left + width,
  bottom: top + height,
});

// Компьютер: широкий виджет сверху, под ним два узких.
const rects = new Map([
  ["summary", box(272, 96, 976, 166)],
  ["unassigned", box(272, 278, 480, 268)],
  ["drivers", box(768, 278, 480, 268)],
]);

describe("nearestEdge", () => {
  it("takes the narrow widget the wide one was moved onto", () => {
    expect(nearestEdge(box(272, 278, 976, 166), rects)).toBe("unassigned");
  });

  it("matches by the bottom corner when moving down onto a taller or shorter widget", () => {
    const column = new Map([
      ["summary", box(16, -2, 380, 310)],
      ["unassigned", box(16, 324, 380, 260)],
    ]);
    expect(nearestEdge(box(16, 274, 380, 310), column)).toBe("unassigned");
  });

  it("stays in place while nothing moved", () => {
    expect(nearestEdge(box(272, 96, 976, 166), rects)).toBe("summary");
  });
});
