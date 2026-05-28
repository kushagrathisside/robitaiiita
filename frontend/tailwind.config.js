/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: "#0A0F1E",
        accent: "#00C9A7",
        surface: "#111827",
        muted: "#6B7280",
        border: "#1F2937",
        light: "#F9FAFB",
      },
      fontFamily: {
        heading: ["Space Grotesk", "sans-serif"],
        body: ["Inter", "sans-serif"],
      },
      boxShadow: {
        "teal-glow": "0 0 20px rgba(0, 201, 167, 0.3)",
        "teal-glow-lg": "0 0 40px rgba(0, 201, 167, 0.2)",
      },
    },
  },
  plugins: [],
}
