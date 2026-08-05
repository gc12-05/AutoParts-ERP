/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: {
          light: '#F7F7F5',
          DEFAULT: '#14171C',
          surface: '#1C2128',
          surfaceLight: '#FFFFFF',
          border: '#2A3038',
          borderLight: '#E4E4E0',
        },
        steel: {
          50: '#EEF2F6', 100: '#DCE3EA', 300: '#8FA3B5', 500: '#3B4B5C', 700: '#232C36', 900: '#171B21',
        },
        amber: {
          400: '#F2A93B', 500: '#E8962A', 600: '#C97E1E',
        },
        danger: '#E5484D',
        success: '#3DB56A',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
      boxShadow: {
        panel: '0 1px 2px rgba(0,0,0,0.04), 0 8px 24px rgba(0,0,0,0.06)',
      },
      borderRadius: {
        panel: '10px',
      },
    },
  },
  plugins: [],
};
