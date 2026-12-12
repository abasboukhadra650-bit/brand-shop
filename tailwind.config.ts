import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: { extend: { colors: { brand: "var(--brand-primary)", brand2: "var(--brand-secondary)" } } },
  plugins: [],
};
export default config;
