/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#04060e",
        void: "#070b18",
        coal: "#0c1224",
        slate2: "#131c36",
        paper: "#eef4ff",
        paperdim: "#8ea0c0",
        cyan2: "#38bdf8",
        violet2: "#8b5cf6",
        stamp: "#f43f5e",
        caught: "#34d399",
        amber2: "#fbbf24",
      },
      fontFamily: {
        display: ['"Orbitron"', '"Space Grotesk"', "sans-serif"],
        sans: ['"Space Grotesk"', "system-ui", "sans-serif"],
        type: ['"Orbitron"', '"IBM Plex Mono"', "monospace"],
        mono: ['"IBM Plex Mono"', "ui-monospace", "monospace"],
      },
      keyframes: {
        slam: {
          "0%": { transform: "scale(1.9) rotate(-10deg)", opacity: "0" },
          "55%": { transform: "scale(0.95) rotate(-5deg)", opacity: "1" },
          "100%": { transform: "scale(1) rotate(-4deg)", opacity: "1" },
        },
        rise: {
          "0%": { transform: "translateY(10px)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-6px)" },
        },
        pulseGlow: {
          "0%, 100%": { opacity: "0.55" },
          "50%": { opacity: "1" },
        },
      },
      animation: {
        slam: "slam 480ms cubic-bezier(.2,.9,.3,1.1) both",
        rise: "rise 340ms cubic-bezier(.2,.8,.2,1) both",
        float: "float 5s ease-in-out infinite",
        "pulse-glow": "pulseGlow 2.4s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};
