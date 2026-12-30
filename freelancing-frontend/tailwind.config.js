module.exports = {
  content: [
  "./src/**/*.js",
  "./public/index.html"
],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e', // Fiverr green
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
        },
        secondary: {
          500: '#1dbf73', // Upwork green
        },
        fiverr: {
          green: '#1dbf73',
          dark: '#404145',
          light: '#f5f5f5',
        },
        upwork: {
          green: '#14a800',
          navy: '#001e00',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Macan', 'Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}