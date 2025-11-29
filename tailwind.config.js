/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: {
          50: '#f6f7fb',
          100: '#e7eaf7',
          200: '#cfd5ec',
          300: '#a9b5dd',
          400: '#7c8dc9',
          500: '#5b6fb5',
          600: '#465899',
          700: '#3b487d',
          800: '#323c65',
          900: '#2d3455',
          950: '#161a2e',
        },
      },
      boxShadow: {
        glass: '0 20px 80px rgba(16, 24, 40, 0.35)',
      },
    },
  },
  plugins: [],
}
