/** @type {import('tailwindcss').Config} */
const flowbite = require("flowbite-react/tailwind");
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}', // Including the `app` directory
    './pages/**/*.{js,ts,jsx,tsx,mdx}', // Including the `pages` directory
    './components/**/*.{js,ts,jsx,tsx,mdx}', // Including the `components` directory
    './src/**/*.{js,ts,jsx,tsx,mdx}', // Including the `src` directory
    'node_modules/flowbite-react/**/*.{js,jsx,ts,tsx}', // Including Flowbite React components
    flowbite.content(),
  ],
  theme: {
    extend: {
      colors: {
        primary: "#2f3bd4",
        main: "#4f6fe8",
        action: "#ffb703",
        secondary: "#1a1460",
        ink: "#1c1a2e",
        paper: "#f6f4ff",
        sat: "#ffb703",
      },
      boxShadow: {
        panel: "0 24px 60px rgba(26, 20, 96, 0.18)",
      },
    },
  },
  safelist: [
    "grid-cols-4",
    "grid-cols-3",
    "grid-cols-2",
    {
      pattern: /bg-(red|blue|yellow|green)/,
    }
  ],
  plugins: [
    flowbite.plugin(),
  ],
}
