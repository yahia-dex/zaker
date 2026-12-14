export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: 'rgb(var(--paper-rgb) / <alpha-value>)',
        card: 'rgb(var(--card-rgb) / <alpha-value>)',
        ink: 'rgb(var(--ink-rgb) / <alpha-value>)',
        soft: 'rgb(var(--soft-rgb) / <alpha-value>)',
        line: 'rgb(var(--line-rgb) / <alpha-value>)',
        nile: 'rgb(var(--nile-rgb) / <alpha-value>)',
        gold: 'rgb(var(--gold-rgb) / <alpha-value>)',
        pen: 'rgb(var(--pen-rgb) / <alpha-value>)',
        ok: 'rgb(var(--ok-rgb) / <alpha-value>)'
      },
      fontFamily: { head: ['"Reem Kufi"', 'sans-serif'], body: ['Plex', 'system-ui', 'sans-serif'] },
      borderRadius: { xl2: '22px' },
      boxShadow: { soft: '0 1px 0 rgba(28,27,25,.05), 0 6px 18px -8px rgba(28,27,25,.18)' }
    }
  },
  plugins: []
}
