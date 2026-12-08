import coreWebVitals from "eslint-config-next/core-web-vitals";
import typescript from "eslint-config-next/typescript";

const config = [
  ...coreWebVitals,
  ...typescript,
  { ignores: [".next*/**", "next-env.d.ts", "storybook-static/**"] },
  { settings: { next: { rootDir: "." } } },
  // `pages/` здесь пустой, Pages Router не используется.
  { rules: { "@next/next/no-html-link-for-pages": "off" } },
];

export default config;
