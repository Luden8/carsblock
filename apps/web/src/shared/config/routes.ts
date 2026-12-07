export const routes = {
  orders: "/orders",
  newOrder: "/orders/new",
  order: (id: string) => `/orders/${id}`,
} as const;
