/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        base: {
          DEFAULT: "#0B0C0F",   // app background
          surface: "#15161A",  // sidebar / panels
          raised: "#1B1D22",   // hover states, composer
          border: "#23252B",   // hairline dividers
        },
        ink: {
          DEFAULT: "#ECEDEE",  // primary text
          muted: "#8B8D93",    // secondary text
          faint: "#54565C",    // timestamps, placeholders
        },
        accent: {
          DEFAULT: "#6E6BFF",
          hover: "#7F7CFF",
          dim: "#2A2A52",      // accent at low opacity contexts (unread dot bg)
        },
        online: "#3DD68C",
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      borderRadius: {
        chat: "18px",
      },
      boxShadow: {
        soft: "0 4px 24px -4px rgba(0,0,0,0.4)",
        composer: "0 -4px 16px -8px rgba(0,0,0,0.3)",
      },
      keyframes: {
        fadeIn: { "0%": { opacity: 0, transform: "translateY(4px)" }, "100%": { opacity: 1, transform: "translateY(0)" } },
        typingDot: { "0%, 80%, 100%": { transform: "scale(0.6)", opacity: 0.4 }, "40%": { transform: "scale(1)", opacity: 1 } },
      },
      animation: {
        fadeIn: "fadeIn 0.18s ease-out",
        typingDot: "typingDot 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [],
}
