/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#080c14",
        coal: "#101724",
        slate2: "#162033",
        line: "#223048",
        paper: "#f1f5f9",
        paperdim: "#8b98b0",
        amber2: "#f5b841",
        caught: "#2ec486",
        stamp: "#e85a5a",
        cyan2: "#7da2c4",
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
        display: ['"Plus Jakarta Sans"', "system-ui", "sans-serif"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      keyframes: {
        rise: {
          "0%": { transform: "translateY(6px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        rise: "rise 220ms ease-out both",
      },
    },
  },
  plugins: [],
};
