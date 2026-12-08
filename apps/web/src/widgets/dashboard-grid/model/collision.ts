type Box = { left: number; top: number; right: number; bottom: number };

/**
 * Виджеты разной ширины, поэтому сравнивать центры (closestCenter) нельзя: широкий виджет
 * не встаёт на место узкого. Цель — тот, с чьим углом совпал угол перетаскиваемого.
 */
export function nearestEdge<Id>(moved: Box, targets: Iterable<[Id, Box]>): Id | undefined {
  let best: Id | undefined;
  let shortest = Infinity;
  for (const [id, box] of targets) {
    const distance = Math.min(
      Math.hypot(box.left - moved.left, box.top - moved.top),
      Math.hypot(box.right - moved.right, box.bottom - moved.bottom),
    );
    if (distance < shortest) [best, shortest] = [id, distance];
  }
  return best;
}
