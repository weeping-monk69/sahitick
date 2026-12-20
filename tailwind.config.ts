import type { Config } from 'tailwindcss';

const config: Config = {
  darkMode: 'class',
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-geist-sans)',
          'var(--font-devanagari)',
          'system-ui',
          'sans-serif',
        ],
        serif: ['var(--font-editorial)', 'Georgia', 'serif'],
        mono: ['var(--font-geist-mono)', 'ui-monospace', 'monospace'],
        devanagari: [
          'var(--font-devanagari)',
          'var(--font-geist-sans)',
          'sans-serif',
        ],
      },
      colors: {
        background: 'var(--background)',
        foreground: 'var(--foreground)',
        surface: {
          950: '#141311',
          900: '#1D1B18',
          850: '#26231E',
          800: '#2E2A24',
        },
      },
    },
  },
  plugins: [],
};
export default config;
