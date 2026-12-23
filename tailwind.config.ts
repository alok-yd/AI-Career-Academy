import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#172033",
        muted: "#68758b",
        brand: { DEFAULT: "#4f6df5", dark: "#3652d9", soft: "#eef1ff" },
        canvas: "#f7f8fc",
      },
      boxShadow: {
        soft: "0 12px 40px rgba(24, 39, 75, 0.07)",
      },
    },
  },
  plugins: [],
};
export default config;
