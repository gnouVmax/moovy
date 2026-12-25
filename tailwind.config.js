/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{html,ts}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          DEFAULT: '#0a0a0a',
          50: '#1a1a1a',
          100: '#141414',
          200: '#0f0f0f',
        },
        surface: 'rgba(20,20,20,0.6)',
        crimson: {
          DEFAULT: '#ff2a5f',
          50: 'rgba(255,42,95,0.05)',
          100: 'rgba(255,42,95,0.1)',
          200: 'rgba(255,42,95,0.2)',
          300: 'rgba(255,42,95,0.3)',
          400: 'rgba(255,42,95,0.4)',
          500: '#ff2a5f',
          600: '#e0244f',
          700: '#c01e40',
        },
        magenta: {
          DEFAULT: '#9d00c4',
          50: 'rgba(157,0,196,0.05)',
          100: 'rgba(157,0,196,0.1)',
          200: 'rgba(157,0,196,0.2)',
          500: '#9d00c4',
          600: '#8500a8',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
      },
      backdropBlur: {
        xs: '2px',
      },
      backgroundImage: {
        'gradient-crimson-magenta': 'linear-gradient(135deg, #ff2a5f, #9d00c4)',
        'gradient-dark': 'linear-gradient(180deg, #0a0a0a 0%, #110811 100%)',
        'gradient-card': 'linear-gradient(135deg, rgba(255,42,95,0.05) 0%, rgba(157,0,196,0.05) 100%)',
      },
      animation: {
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in': 'scaleIn 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 20px rgba(255,42,95,0.4), 0 0 40px rgba(157,0,196,0.2)' },
          '50%': { boxShadow: '0 0 40px rgba(255,42,95,0.7), 0 0 80px rgba(157,0,196,0.4)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        slideUp: {
          from: { opacity: '0', transform: 'translateY(20px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.9)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
      },
      boxShadow: {
        'crimson': '0 0 20px rgba(255,42,95,0.3)',
        'crimson-lg': '0 0 40px rgba(255,42,95,0.5)',
        'magenta': '0 0 20px rgba(157,0,196,0.3)',
        'glass': '0 8px 32px rgba(0,0,0,0.5)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
}
