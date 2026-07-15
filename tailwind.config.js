/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./components/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        primary: "#2563EB",
        background: "#F8FAFC",
        card: "#FFFFFF",
        textMain: "#111827",
        success: "#22C55E",
        warning: "#F59E0B",
        danger: "#EF4444",
        border: "#E5E7EB",
      },
    },
  },
  plugins: [],
};
