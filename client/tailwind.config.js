/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d6fe',
          300: '#a5b9fc',
          400: '#7e93f8',
          500: '#4f63e7',
          600: '#1e3a8a', // Deep Navy Primary
          700: '#172554', // Deeper Navy
          800: '#0f172a',
          900: '#090e1a',
        },
        teal: {
          500: '#14b8a6',
          600: '#0d9488', // Secondary Teal
          700: '#0f766e',
        },
        purple: {
          500: '#8b5cf6', // Accent Soft Purple
          600: '#7c3aed',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
