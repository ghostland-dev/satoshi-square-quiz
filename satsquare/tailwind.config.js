/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      // The values are in src/app/globals.css.
      colors: {
        night: "var(--ss-night)",
        primary: "var(--ss-blue)",
        main: "var(--ss-main)",
        action: "var(--ss-gold)",
        ink: "var(--ss-ink)",
        muted: "var(--ss-muted)",
        soft: "var(--ss-soft)",
        line: "var(--ss-line)",
        danger: "var(--ss-red)",
        success: "var(--ss-green)",
      },
    },
  },
  plugins: [],
};
