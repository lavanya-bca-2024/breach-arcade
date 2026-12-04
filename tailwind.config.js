export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arcade: {
          bg:       '#070612',
          surface:  '#110e24',
          cyan:     '#00f5ff',
          emerald:  '#10b981',
          crimson:  '#ff2d55',
          violet:   '#a855f7',
          magenta:  '#ff2e93',
          amber:    '#fbbf24',
        }
      },
      fontFamily: {
        mono: ['JetBrains Mono', 'Fira Code', 'ui-monospace', 'monospace']
      }
    }
  }
}
