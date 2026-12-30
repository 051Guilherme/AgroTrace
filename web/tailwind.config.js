export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        escuro: '#10261c',
        verde: '#1e6a42',
        'verde-claro': '#e5f0e9',
        dourado: '#efb749',
        pendente: '#966505',
        creme: '#f4f1e8',
        texto: '#13261c',
        suave: '#55635b',
        borda: '#e0dccd',
        erro: '#a3271d',
      },
      fontFamily: { sans: ['"DM Sans"', 'system-ui', 'sans-serif'] },
    },
  },
};
