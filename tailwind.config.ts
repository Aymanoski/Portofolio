import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)"],
        mono: ["var(--font-mono)"],
      },
      colors: {
        ground: {
          DEFAULT: "#e8eaec",
          deep: "#dde0e3",
          lift: "#f2f3f5",
        },
        ink: {
          DEFAULT: "#15171a",
          soft: "#5a6068",
        },
        laser: {
          DEFAULT: "#ff4f1f",
          deep: "#c8330b",
        },
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
      },
      maxWidth: {
        bay: "88rem",
      },
    },
  },
  plugins: [],
};

export default config;
