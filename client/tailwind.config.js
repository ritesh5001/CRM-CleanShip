/** @type {import('tailwindcss').Config} */

// Liquid-glass theme. `brand` is no longer a blue: it is an "ink" scale driven
// by CSS variables (see index.css) so it can flip in dark mode. In light mode
// brand-600 is near-black ink (primary buttons, active states) and brand-50…200
// are soft lavender tints; in dark mode the scale inverts to white ink with
// lavender tints, so every existing `bg-brand-*` / `text-brand-*` class keeps
// meaning "the primary colour" without touching each page.
const ink = (n) => `rgb(var(--brand-${n}) / <alpha-value>)`;

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      colors: {
        brand: {
          50: ink(50),
          100: ink(100),
          200: ink(200),
          300: ink(300),
          400: ink(400),
          500: ink(500),
          600: ink(600),
          700: ink(700),
          800: ink(800),
          900: ink(900),
        },
        ink: '#16161d',
      },
      // Softer, rounder geometry across the whole app.
      borderRadius: {
        lg: '0.75rem',
        xl: '1.125rem',
        '2xl': '1.5rem',
        '3xl': '1.75rem',
      },
      boxShadow: {
        glass:
          'inset 0 1px 0 rgb(255 255 255 / 0.75), 0 1px 2px rgb(20 20 50 / 0.04), 0 12px 32px -16px rgb(20 20 50 / 0.18)',
        'glass-lg':
          'inset 0 1px 0 rgb(255 255 255 / 0.8), 0 2px 6px rgb(20 20 50 / 0.05), 0 30px 60px -24px rgb(20 20 50 / 0.3)',
        pill: '0 1px 2px rgb(20 20 50 / 0.08), 0 4px 12px -4px rgb(20 20 50 / 0.18)',
      },
      backdropBlur: {
        glass: '24px',
      },
    },
  },
  plugins: [],
};
