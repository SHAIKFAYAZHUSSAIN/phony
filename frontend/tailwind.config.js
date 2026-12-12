/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#FBF9F5',
        stone: '#F3EFE8',
        ink: '#182026',
        muted: '#525C65',
        borderline: '#E4DDD2',
        forest: {
          DEFAULT: '#1B5E4A',
          dark: '#134637',
          soft: '#EAF3EF',
        },
        terracotta: {
          DEFAULT: '#B85D19',
          soft: '#FDF3EB',
        },
        amber: {
          coach: '#9A6700',
          soft: '#FEF8E7',
        },
        crimson: {
          soft: '#FDECEC',
          ink: '#B43C2E',
        },
      },
      fontFamily: {
        serif: ['"Newsreader"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
