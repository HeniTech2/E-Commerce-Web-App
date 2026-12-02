/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        // Text
        ink: "#3B2A33",
        ink2: "#5A4651",

        // Surfaces
        paper: "#FFFFFF",
        paper2: "#FFF8F9",
        surface: "#FDF0F3",
        blush: "#FDF2F4",
        blush2: "#FBE4EA",
        border: "#F6DCE3",

        // Brand (Yuna rose)
        primary: "#C85A7C",
        primaryDark: "#A8456A",
        primaryLight: "#FBE4EA",
        accent: "#F2A9BD",
        plum: "#7A3B55",
        sidebar: "#4A3A45",

        // Status
        success: "#4CAF7A",
        warning: "#E8A04C",
        danger: "#D9534F",

        // Muted text
        stone: "#8A7580",
        stoneLight: "#B9A5AE",

        // Legacy aliases (kept so existing components don't break)
        clay: "#C85A7C",
        gold: "#F2A9BD",
      },
      fontFamily: {
        display: ["Playfair Display", "Georgia", "serif"],
        body: ["Inter", "sans-serif"],
        script: ["Dancing Script", "cursive"],
        mono: ["JetBrains Mono", "monospace"],
      },
      boxShadow: {
        card: "0 2px 8px 0 rgba(200, 90, 124, 0.06), 0 1px 2px 0 rgba(200, 90, 124, 0.04)",
        cardHover:
          "0 10px 24px -6px rgba(200, 90, 124, 0.18), 0 4px 8px -4px rgba(200, 90, 124, 0.10)",
        dropdown:
          "0 14px 30px -8px rgba(122, 59, 85, 0.18), 0 4px 8px -4px rgba(122, 59, 85, 0.08)",
        soft: "0 6px 20px -6px rgba(200, 90, 124, 0.20)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
      },
      backgroundImage: {
        "blush-gradient":
          "linear-gradient(135deg, #FDF2F4 0%, #FBE4EA 100%)",
        "rose-gradient":
          "linear-gradient(135deg, #D4688A 0%, #C85A7C 100%)",
      },
    },
  },
  plugins: [],
}