/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'crypto-purple': '#8b5cf6',
        'crypto-blue': '#3b82f6',
        'crypto-dark': '#0a0a0c',
      },
    },
  },
  plugins: [],
}