import type { Order } from "@carsblock/contracts";
import { loadByDriver, onMap, sumByCurrency } from "./summary";

const order = (fields: Partial<Order>) => ({ status: "new", ...fields }) as Order;
const point = { lat: 1, lon: 2 };

describe("сводка по заявкам", () => {
  it("суммы считает отдельно по валютам и без отменённых", () => {
    const orders = [
      order({ price: { amountMinor: 100, currency: "USD" } }),
      order({ price: { amountMinor: 200, currency: "USD" }, status: "delivered" }),
      order({ price: { amountMinor: 900, currency: "KGS" } }),
      order({ price: { amountMinor: 5000, currency: "USD" }, status: "cancelled" }),
      order({}),
    ];
    expect(sumByCurrency(orders)).toEqual([
      { currency: "KGS", amountMinor: 900 },
      { currency: "USD", amountMinor: 300 },
    ]);
  });

  it("занятость водителя — это назначенные и в пути, свободные тоже видны", () => {
    const nurlan = { id: "1", name: "Нурлан" };
    const erlan = { id: "2", name: "Эрлан" };
    const orders = [
      order({ driver: nurlan, status: "assigned" }),
      order({ driver: nurlan, status: "in_transit" }),
      order({ driver: nurlan, status: "delivered" }),
    ];
    expect(loadByDriver(orders, [erlan, nurlan])).toEqual([
      { ...nurlan, active: 2 },
      { ...erlan, active: 0 },
    ]);
  });

  it("на карту идут только заявки с обеими точками, отменённые не идут", () => {
    const both = { originPoint: point, destinationPoint: point };
    const orders = [
      order({ id: "a", ...both }),
      order({ id: "b", originPoint: point }),
      order({ id: "c", ...both, status: "cancelled" }),
    ];
    expect(onMap(orders).map((item) => item.id)).toEqual(["a"]);
  });
});
