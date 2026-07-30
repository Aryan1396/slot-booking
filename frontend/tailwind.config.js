/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F7F7F3',
        ink: '#161A20',
        muted: '#646B78',
        line: '#E3E2DA',
        field: {
          50: '#EAF3F0',
          100: '#CFE4DC',
          400: '#2E8E74',
          500: '#1F6F5C',
          600: '#175748',
          700: '#123F34',
        },
        amber: {
          500: '#C97A2E',
          600: '#A9611F',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'sans-serif'],
        body: ['"Inter"', 'sans-serif'],
        mono: ['"IBM Plex Mono"', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(22, 26, 32, 0.04), 0 8px 24px rgba(22, 26, 32, 0.06)',
      },
      borderRadius: {
        xl2: '1.25rem',
      },
    },
  },
  plugins: [],
};
