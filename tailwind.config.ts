import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-inter)", "-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      colors: {
        apple: {
          bg: "#FFFFFF",
          surface: "#F5F5F7",
          subtle: "#FAFAFA",
          ink: "#1D1D1F",
          secondary: "#6E6E73",
          muted: "#86868B",
          blue: "#0071E3",
          blueHover: "#0077ED",
        },
      },
    },
  },
  plugins: [],
};

export default config;
