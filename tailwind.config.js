/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        ink: '#16302B',
        'ink-light': '#1F433C',
        paper: '#F4EFE2',
        'paper-dim': '#E9E2CE',
        owe: '#B8452F',
        'owe-light': '#F3DCD3',
        owed: '#3F6E4E',
        'owed-light': '#DCE8DA',
        stamp: '#C99A2E',
        charcoal: '#241F17',
      },
      fontFamily: {
        display: ['"Roboto Slab"', 'Georgia', 'serif'],
        body: ['"Inter"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      backgroundImage: {
        perforation:
          'repeating-linear-gradient(90deg, transparent, transparent 6px, rgba(36,31,23,0.15) 6px, rgba(36,31,23,0.15) 7px)',
      },
    },
  },
  plugins: [],
}

