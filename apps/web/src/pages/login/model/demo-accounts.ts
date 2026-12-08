// Те же аккаунты, что создаёт API в apps/api/internal/devseed.
export const demoAccounts = [
  { role: "owner", name: "Айбек", login: "owner@demo.test", password: "demo-password" },
  { role: "logist", name: "Гульнара", login: "logist@demo.test", password: "demo-password" },
  { role: "driver", name: "Нурлан", login: "+996555000001", password: "demo-password" },
] as const;
