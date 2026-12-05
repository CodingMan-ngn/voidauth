import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
      },
      colors: {
        void: {
          bg: "#050505",
          card: "#0A0A0A",
          border: "#1E1E1E",
        },
      },
    },
  },
  plugins: [],
};
export default config;
