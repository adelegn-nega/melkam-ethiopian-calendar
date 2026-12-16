/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        forest: '#174d3d',
        gold: '#c99432',
        crimson: '#a43e45',
        canvas: '#f7f8f5',
      },
      fontFamily: {
        sans: ['DM Sans', 'Noto Sans Ethiopic', 'sans-serif'],
        ethiopic: ['Noto Sans Ethiopic', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
