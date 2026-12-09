/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        industrial: {
          base: '#F6F5F1',
          surface: '#FFFFFF',
          ink: '#14171A',
          muted: '#5A6068',
          border: '#E2DFD7',
          accent: '#E04F16',
          accentHover: '#C2410C',
          steel: '#262B31'
        }
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'Inter', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace']
      }
    }
  },
  plugins: []
};
