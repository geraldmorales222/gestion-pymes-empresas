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
        // Aquí puedes definir tus colores actuales para no perderlos
        'bg-card': 'var(--bg-card)',
        'border-color': 'var(--border-color)',
      }
    },
  },
  plugins: [],
}