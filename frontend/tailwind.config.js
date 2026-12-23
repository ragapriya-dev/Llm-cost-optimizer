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
        ink: {
          950: "#0B1120",
          900: "#0F172A",
          700: "#334155",
          500: "#64748B",
          400: "#94A3B8",
        },
        canvas: {
          DEFAULT: "#F8FAFC",
          subtle: "#F1F5F9",
        },
        savings: {
          DEFAULT: "#059669",
          dark: "#047857",
          soft: "#ECFDF5",
          border: "#A7F3D0",
        },
      },
    },
  },
  plugins: [],
};
