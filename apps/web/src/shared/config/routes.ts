export const routes = {
  orders: "/orders",
  newOrder: "/orders/new",
  order: (id: string) => `/orders/${id}`,
  team: "/team",
  roles: "/team/roles",
  tariffs: "/team/tariffs",
  dashboard: "/dashboard",
  map: "/map",
  planner: "/planner",
  login: "/login",
  invite: "/invite",
} as const;
