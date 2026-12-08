import type { Order } from "@carsblock/contracts";

const base = { allowedTransitions: [], canAssignDriver: false, createdAt: "2026-12-01T09:00:00Z" } satisfies Partial<Order>;

export const orderFixtures: Order[] = [
  {
    ...base,
    id: "1",
    number: 1,
    status: "new",
    clientName: "ОсОО «Автоимпорт»",
    vehicle: "Toyota Camry 2022",
    origin: "Дубай",
    destination: "Бишкек",
    price: { amountMinor: 180000, currency: "USD" },
  },
  {
    ...base,
    id: "2",
    number: 2,
    status: "in_transit",
    driver: { id: "d1", name: "Нурлан" },
    clientName: "ИП Асанов",
    vehicle: "Lexus GX 470",
    vin: "UZJ120-0012345",
    origin: "Алматы",
    destination: "Ош",
    price: { amountMinor: 6500000, currency: "KGS" },
  },
];
