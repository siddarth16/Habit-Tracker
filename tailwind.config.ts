import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50:  "#fdf8f3",
          100: "#f5ead8",
          200: "#e8d0b0",
          300: "#d4b08a",
          400: "#c08b60",
          500: "#a97040",
          600: "#8b5a30",
          700: "#6e4422",
          800: "#4e2f15",
          900: "#2e1a0a",
        },
        cream: {
          50:  "#fefcf9",
          100: "#fdf8f0",
          200: "#f9eedb",
        },
        success: "#4caf7d",
        warning: "#e8a838",
        danger:  "#e05c5c",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
      },
      boxShadow: {
        warm: "0 2px 24px 0 rgba(169,112,64,0.10)",
        "warm-lg": "0 8px 40px 0 rgba(169,112,64,0.15)",
        card: "0 1px 4px 0 rgba(46,26,10,0.08)",
      },
      animation: {
        "score-pop": "scorePop 0.5s cubic-bezier(0.34,1.56,0.64,1) both",
        "check-bounce": "checkBounce 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
        "fade-up": "fadeUp 0.4s ease both",
        "progress-fill": "progressFill 0.8s ease both",
        "pulse-slow": "pulse 3s ease-in-out infinite",
      },
      keyframes: {
        scorePop: {
          "0%":   { transform: "scale(0.7)", opacity: "0" },
          "100%": { transform: "scale(1)",   opacity: "1" },
        },
        checkBounce: {
          "0%":   { transform: "scale(0.6)", opacity: "0" },
          "100%": { transform: "scale(1)",   opacity: "1" },
        },
        fadeUp: {
          "0%":   { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)",    opacity: "1" },
        },
        progressFill: {
          "0%":   { width: "0%" },
          "100%": { width: "var(--progress-width)" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
