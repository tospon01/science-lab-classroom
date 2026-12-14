/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Prompt"', '"Sarabun"', 'sans-serif'],
        body: ['"Sarabun"', '"Prompt"', 'sans-serif'],
      },
      colors: {
        lab: {
          bg: '#F8FAFC',
          cream: '#FFFDF7',
          ink: '#0F172A',
        },
      },
      boxShadow: {
        lab: '0 8px 30px -8px rgba(15, 23, 42, 0.08)',
        card: '0 4px 16px -4px rgba(15, 23, 42, 0.06)',
      },
    },
  },
  plugins: [],
};
