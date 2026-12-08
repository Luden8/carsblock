import fsd from "@feature-sliced/steiger-plugin";
import { defineConfig } from "steiger";

export default defineConfig([
  ...fsd.configs.recommended,
  // Пока продукт мал, почти каждый слайс используется один раз. Включить после MVP.
  { rules: { "fsd/insignificant-slice": "off" } },
]);
