import "server-only";
import { cookies } from "next/headers";

const name = "cb_session";
const maxAge = 60 * 60 * 24 * 30;

export async function readSessionToken() {
  return (await cookies()).get(name)?.value;
}

/**
 * httpOnly: токен недоступен скриптам страницы. В боевой сборке cookie уходит только по HTTPS
 * (браузеры делают исключение для localhost).
 */
export async function writeSessionToken(token: string) {
  (await cookies()).set(name, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  });
}

export async function clearSessionToken() {
  (await cookies()).delete(name);
}
