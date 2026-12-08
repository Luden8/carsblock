export const routes = {
  orders: "/orders",
  newOrder: "/orders/new",
  order: (id: string) => `/orders/${id}`,
  team: "/team",
  login: "/login",
  invite: "/invite",
} as const;
