import type { Config } from 'tailwindcss'

export default {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        /* NovelForge brand palette */
        paper: 'var(--color-paper)',
        'paper-2': 'var(--color-paper-2)',
        'paper-3': 'var(--color-paper-3)',
        'paper-4': 'var(--color-paper-4)',
        ink: 'var(--color-ink)',
        'ink-2': 'var(--color-ink-2)',
        faint: 'var(--color-faint)',
        rule: 'var(--color-rule)',
        'accent-2': 'var(--color-accent-2)',
        success: 'var(--color-success)',
        warning: 'var(--color-warning)',
        error: 'var(--color-error)',

        /* shadcn/ui semantic aliases (mapped to NovelForge palette) */
        background: 'var(--color-paper)',
        foreground: 'var(--color-ink)',
        card: {
          DEFAULT: 'var(--color-paper-2)',
          foreground: 'var(--color-ink)',
        },
        popover: {
          DEFAULT: 'var(--color-paper-2)',
          foreground: 'var(--color-ink)',
        },
        primary: {
          DEFAULT: 'var(--color-accent)',
          foreground: 'var(--color-paper)',
        },
        secondary: {
          DEFAULT: 'var(--color-paper-3)',
          foreground: 'var(--color-ink-2)',
        },
        muted: {
          DEFAULT: 'var(--color-paper-3)',
          foreground: 'var(--color-muted)',
        },
        accent: {
          DEFAULT: 'var(--color-accent)',
          foreground: 'var(--color-paper)',
        },
        destructive: {
          DEFAULT: 'var(--color-error)',
          foreground: 'var(--color-ink)',
        },
        border: 'var(--color-rule)',
        input: 'var(--color-rule)',
        ring: 'var(--color-accent)',
      },
      fontFamily: {
        display: ['Fraunces', 'ui-serif', 'Georgia', 'serif'],
        body: ['Geist', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['Geist Mono', 'ui-monospace', 'monospace'],
      },
      borderRadius: {
        lg: 'var(--radius-md)',
        md: 'var(--radius-md)',
        sm: 'var(--radius-sm)',
        xl: 'var(--radius-lg)',
      },
    },
  },
  plugins: [],
} satisfies Config
