/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
      },
      colors: {
        navy: {
          bg: "#080D1B",
          surface: "#10182B",
          card: "#151F35",
          elevated: "#1B2742",
          border: "#26334D",
        },
        brand: {
          violet: "#8B5CF6",
          violetDark: "#7C3AED",
          cyan: "#22D3EE",
          cyanSoft: "#67E8F9",
        },
        content: {
          primary: "#F8FAFC",
          secondary: "#CBD5E1",
          muted: "#94A3B8",
        },
        savings: {
          DEFAULT: "#34D399",
          dark: "#10B981",
          soft: "rgba(52, 211, 153, 0.12)",
          border: "rgba(52, 211, 153, 0.3)",
        },
      },
      keyframes: {
        fadeUp: {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-up": "fadeUp 0.45s cubic-bezier(0.16, 1, 0.3, 1) both",
      },
    },
  },
  plugins: [],
};
