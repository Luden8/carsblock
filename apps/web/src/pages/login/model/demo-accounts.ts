// Те же аккаунты, что создаёт API в apps/api/internal/devseed.
export const demoAccounts = [
  { role: "owner", login: "owner@demo.test", password: "demo-password" },
  { role: "logist", login: "logist@demo.test", password: "demo-password" },
  { role: "driver", login: "+996555000001", password: "demo-password" },
] as const;
