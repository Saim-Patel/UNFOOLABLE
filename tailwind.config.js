/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0b0b0c",
        coal: "#141416",
        slate2: "#1c1c20",
        paper: "#e8e1d0",
        paperdim: "#b9b3a3",
        stamp: "#d63b2f",
        caught: "#3fae6a",
        amber2: "#d9a441",
      },
      fontFamily: {
        type: ['"Special Elite"', '"Courier New"', "monospace"],
        mono: ['"IBM Plex Mono"', '"Courier New"', "monospace"],
      },
      keyframes: {
        slam: {
          "0%": { transform: "scale(2.4) rotate(-14deg)", opacity: "0" },
          "55%": { transform: "scale(0.94) rotate(-9deg)", opacity: "1" },
          "100%": { transform: "scale(1) rotate(-8deg)", opacity: "1" },
        },
        rise: {
          "0%": { transform: "translateY(8px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      animation: {
        slam: "slam 520ms cubic-bezier(.2,.9,.3,1.1) both",
        rise: "rise 300ms ease-out both",
      },
    },
  },
  plugins: [],
};
