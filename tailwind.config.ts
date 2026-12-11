import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './lib/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        noir: {
          DEFAULT: '#07080A',
          950: '#050608',
          900: '#0A0C0F',
          850: '#0D0F13',
          800: '#101317',
          700: '#161A20',
          600: '#1E242B',
        },
        ink: {
          DEFAULT: '#F4F1EA',
          dim: '#B6B1A9',
          faint: '#7C7872',
          ghost: '#565350',
        },
        amber: {
          50: '#FDF6E9',
          100: '#FAE9C6',
          200: '#F6D797',
          300: '#F2C167',
          400: '#EFA945',
          500: '#E9942C',
          600: '#CD7718',
          700: '#A45A12',
          800: '#7A4310',
          900: '#4E2C0C',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['var(--font-serif)', 'ui-serif', 'Georgia', 'serif'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      letterSpacing: {
        brand: '0.34em',
        wider: '0.0625em',
      },
      borderRadius: {
        '4xl': '1.75rem',
        '5xl': '2.25rem',
      },
      boxShadow: {
        poster: '0 18px 40px -22px rgba(0,0,0,0.9)',
        lift: '0 28px 70px -30px rgba(0,0,0,0.95)',
        dock: '0 28px 60px -24px rgba(0,0,0,0.85)',
        amber: '0 16px 44px -18px rgba(233,148,44,0.55)',
      },
      transitionTimingFunction: {
        swift: 'cubic-bezier(0.22, 1, 0.36, 1)',
        sheet: 'cubic-bezier(0.32, 0.72, 0, 1)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translateY(14px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'fade-in': {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
        kenburns: {
          from: { transform: 'scale(1.06) translate3d(0,0,0)' },
          to: { transform: 'scale(1.14) translate3d(-1.2%, -0.8%, 0)' },
        },
        'pulse-soft': {
          '0%, 100%': { opacity: '0.55' },
          '50%': { opacity: '1' },
        },
        'fade-out': {
          from: { opacity: '1', transform: 'translateY(0) scale(1)' },
          to: { opacity: '0', transform: 'translateY(6px) scale(0.97)' },
        },
        'sheet-up': {
          from: { opacity: '0', transform: 'translateY(100%)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'card-in': {
          from: { opacity: '0', transform: 'translateY(16px) scale(0.97)' },
          to: { opacity: '1', transform: 'translateY(0) scale(1)' },
        },
        'blur-in': {
          from: { opacity: '0', filter: 'blur(10px)' },
          to: { opacity: '1', filter: 'blur(0)' },
        },
        pop: {
          '0%': { transform: 'scale(0.82)', opacity: '0' },
          '55%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        'float-slow': {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.6s cubic-bezier(0.22,1,0.36,1) both',
        'fade-in': 'fade-in 0.5s ease both',
        'scale-in': 'scale-in 0.35s cubic-bezier(0.22,1,0.36,1) both',
        shimmer: 'shimmer 1.8s infinite',
        kenburns: 'kenburns 24s ease-out both',
        'pulse-soft': 'pulse-soft 2.6s ease-in-out infinite',
        'fade-out': 'fade-out 0.22s cubic-bezier(0.4,0,1,1) both',
        'sheet-up': 'sheet-up 0.42s cubic-bezier(0.32,0.72,0,1) both',
        'card-in': 'card-in 0.5s cubic-bezier(0.22,1,0.36,1) both',
        'blur-in': 'blur-in 0.6s cubic-bezier(0.22,1,0.36,1) both',
        pop: 'pop 0.32s cubic-bezier(0.22,1,0.36,1) both',
        'float-slow': 'float-slow 5s ease-in-out infinite',
      },
    },
  },
  plugins: [],
}

export default config
