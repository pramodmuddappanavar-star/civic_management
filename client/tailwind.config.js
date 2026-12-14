/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Kannada"', 'system-ui', 'sans-serif']
      },
      colors: {
        navy: {
          950: '#040D21',
          900: '#071633',
          800: '#0B2149',
          700: '#102D63'
        },
        cyanGlow: '#00D4FF',
        amberGov: '#F5B731'
      },
      boxShadow: {
        glow: '0 0 25px rgba(0, 212, 255, 0.22)',
        gold: '0 8px 24px rgba(245, 183, 49, 0.35)'
      }
    }
  },
  plugins: []
};
