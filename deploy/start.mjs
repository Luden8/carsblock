// Запускает API и web в одном контейнере. Если падает один, останавливается всё:
// хостинг перезапустит контейнер целиком.
import { spawn } from "node:child_process";

const api = "127.0.0.1:8180";
const children = [
  spawn("./bin/api", { stdio: "inherit", env: { ...process.env, API_ADDR: api } }),
  spawn("node", ["apps/web/server.js"], {
    stdio: "inherit",
    env: { ...process.env, API_URL: `http://${api}`, HOSTNAME: "0.0.0.0" },
  }),
];

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) child.kill("SIGTERM");
}

for (const child of children) {
  child.on("error", () => stop(1));
  child.on("exit", (code) => stop(code ?? 1));
}
process.on("SIGTERM", () => stop(0));
process.on("SIGINT", () => stop(0));
