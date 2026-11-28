import animate from 'tailwindcss-animate'
import defaultTheme from 'tailwindcss/defaultTheme.js'

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        'surface-1': '#0f1d26',
        'surface-2': '#11222c',
        ink: { DEFAULT: 'var(--ink)', 2: 'var(--ink-2)', 3: 'var(--ink-3)' },
        hairline: 'var(--hairline)',
        'hairline-strong': 'var(--hairline-strong)',
        rivect: {
          medianoche: '#0a151c',
          'medianoche-2': '#11222c',
          'surface-2': '#172d39',
          pizarra: '#405c6b',
          mandarin: '#ff762e',
          'mandarin-hover': '#e6621b',
          cream: '#f7f5ef',
          ink: '#f7f5ef',
          'ink-2': '#c4d0d7',
          'ink-3': '#8aa2b0',
        },
        project: {
          pulso: 'hsl(var(--project-pulso))',
          landur: 'hsl(var(--project-landur))',
          studio: 'hsl(var(--project-studio))',
          retail: 'hsl(var(--project-retail))',
          general: 'hsl(var(--project-general))',
        },
        status: {
          pending: 'hsl(var(--status-pending))',
          progress: 'hsl(var(--status-progress))',
          done: 'hsl(var(--status-done))',
          blocked: 'hsl(var(--status-blocked))',
        },
      },
      borderRadius: {
        card: 'var(--radius-card)',
        control: 'var(--radius-control)',
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      boxShadow: {
        card: 'var(--shadow-card)',
        hover: 'var(--shadow-hover)',
      },
      transitionTimingFunction: {
        spring: 'var(--ease-spring)',
        out: 'var(--ease-out)',
        soft: 'var(--ease-soft)',
      },
      fontSize: {
        display: ['clamp(2.5rem,5vw,3.5rem)', { lineHeight: '1.05', letterSpacing: '-0.03em', fontWeight: '600' }],
        title: ['1.75rem', { lineHeight: '1.14', letterSpacing: '-0.02em', fontWeight: '600' }],
        headline: ['1.3125rem', { lineHeight: '1.38', letterSpacing: '-0.012em', fontWeight: '600' }],
        body: ['0.9375rem', { lineHeight: '1.47', letterSpacing: '-0.01em' }],
        caption: ['0.75rem', { lineHeight: '1.33' }],
      },
      fontFamily: {
        sans: [
          '-apple-system',
          'BlinkMacSystemFont',
          '"SF Pro Text"',
          '"Geist Variable"',
          '"Segoe UI Variable"',
          'system-ui',
          'sans-serif',
        ],
        mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
      },
      keyframes: {
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      animation: {
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [animate],
}
