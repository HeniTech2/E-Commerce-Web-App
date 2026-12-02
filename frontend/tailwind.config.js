/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#3B2430",
        ink2: "#5A3A48",
        paper: "#FFFFFF",
        paper2: "#FFF7FA",
        surface: "#FDEEF3",
        border: "#F6D9E3",
        primary: "#D6618A",
        primaryDark: "#B8457A",
        primaryLight: "#FDEAF1",
        accent: "#F4B6CB",
        blush: "#FFF1F5",
        blush2: "#FBDDE7",
        rose2: "#F9C9D9",
        plum: "#8E3B64",
        success: "#2F9E6B",
        warning: "#E39A3B",
        danger: "#D6455D",
        stone: "#8A6F7B",
        stoneLight: "#C9A9B7",
        clay: "#D6618A",
        gold: "#F4B6CB",
      },
      fontFamily: {
        display: ["Playfair Display", "Georgia", "serif"],
        body: ["Inter", "sans-serif"],
        script: ["Dancing Script", "cursive"],
        mono: ["Inter", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 10px -2px rgba(214, 97, 138, 0.10), 0 1px 3px rgba(214, 97, 138, 0.08)",
        cardHover: "0 12px 28px -8px rgba(214, 97, 138, 0.28), 0 4px 8px -4px rgba(214, 97, 138, 0.12)",
        soft: "0 4px 14px -4px rgba(214, 97, 138, 0.30)",
        dropdown: "0 14px 32px -8px rgba(142, 59, 100, 0.22)",
      },
      backgroundImage: {
        "blush-gradient": "linear-gradient(135deg, #FFF1F5 0%, #FBDDE7 60%, #F9C9D9 100%)",
        "rose-gradient": "linear-gradient(135deg, #E07A9F 0%, #D6618A 100%)",
      },
      borderRadius: {
        xl: "1rem",
        "2xl": "1.5rem",
        "3xl": "2rem",
      },
    },
  },
  plugins: [],
}