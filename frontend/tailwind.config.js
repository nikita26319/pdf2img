/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        dark: {
          900: '#0f0e17',
          800: '#1a1825',
          700: '#252336',
          600: '#312f47',
          500: '#3d3a58',
        },
        brand: {
          50:  '#fdf4ff',
          100: '#fae8ff',
          200: '#f5d0fe',
          300: '#e879f9',
          400: '#c084fc',
          500: '#a855f7',
          600: '#9333ea',
          700: '#7e22ce',
        },
        pink: {
          400: '#f472b6',
          500: '#ec4899',
          600: '#db2777',
        },
        neon: {
          purple: '#a855f7',
          pink:   '#ec4899',
          cyan:   '#06b6d4',
          green:  '#10b981',
          orange: '#f97316',
        },
      },
      backgroundImage: {
        'gradient-brand': 'linear-gradient(135deg, #a855f7, #ec4899)',
        'gradient-brand-h': 'linear-gradient(90deg, #a855f7, #ec4899, #f97316)',
        'gradient-dark': 'linear-gradient(135deg, #1a1825, #252336)',
        'gradient-card': 'linear-gradient(135deg, rgba(168,85,247,0.08), rgba(236,72,153,0.05))',
      },
      animation: {
        'float': 'float 6s ease-in-out infinite',
        'pulse-slow': 'pulse 3s ease-in-out infinite',
        'shimmer': 'shimmer 2s infinite',
        'bounce-slow': 'bounce 2s infinite',
        'spin-slow': 'spin 8s linear infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        glow: {
          '0%': { boxShadow: '0 0 20px rgba(168,85,247,0.3)' },
          '100%': { boxShadow: '0 0 40px rgba(236,72,153,0.5)' },
        },
      },
      boxShadow: {
        'glow-purple': '0 0 30px rgba(168,85,247,0.3)',
        'glow-pink': '0 0 30px rgba(236,72,153,0.3)',
        'glow-brand': '0 0 40px rgba(168,85,247,0.2), 0 0 80px rgba(236,72,153,0.1)',
        'card': '0 4px 24px rgba(0,0,0,0.4)',
      },
    },
  },
  plugins: [],
}
