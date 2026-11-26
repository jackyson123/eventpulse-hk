import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#FAF8F5",
        paper2: "#F3EFE8",
        ink: "#1A1A1A",
        muted: "#6E6862",
        faint: "#9A938B",
        line: "#E6DFD4",
        emerald: { DEFAULT: "#059669", deep: "#047857", pale: "#E7F4EE" },
        genre: {
          music: "#B45309",
          opera: "#9F1239",
          dance: "#A21CAF",
          exhibition: "#4338CA",
          theatre: "#0F766E",
          film: "#334155",
          family: "#EA580C",
          workshop: "#4D7C0F",
          library: "#0369A1",
          variety: "#7E22CE",
          talk: "#78350F",
          other: "#57534E",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "PingFang HK",
          "Noto Sans TC",
          "Noto Sans CJK KR",
          "WenQuanYi Zen Hei",
          "Microsoft JhengHei",
          "sans-serif",
        ],
        serif: [
          "Iowan Old Style",
          "Palatino Linotype",
          "Georgia",
          "Songti TC",
          "Noto Serif TC",
          "Noto Serif CJK KR",
          "Source Han Serif TC",
          "SimSun",
          "serif",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(26,26,26,0.04), 0 14px 30px -26px rgba(26,26,26,0.35)",
        lift: "0 26px 60px -34px rgba(26,26,26,0.45)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "drawer-in": {
          "0%": { transform: "translateX(28px)" },
          "100%": { transform: "translateX(0)" },
        },
      },
      animation: {
        "fade-up": "fade-up .32s ease-out both",
        "drawer-in": "drawer-in .28s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
