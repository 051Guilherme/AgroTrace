const DESENHOS = {
  email: 'M4 5h16v14H4zM4 6l8 7 8-7',
  cadeado: 'M6 11h12v9H6zM8.5 11V7.5a3.5 3.5 0 0 1 7 0V11',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM5 20c0-3.5 3-5.5 7-5.5s7 2 7 5.5',
  semSinal: 'M4 4l16 16M8 8a5 5 0 0 0-1.500 9.500H16M11 6.500a5.500 5.500 0 0 1 6.500 4.500 3.500 3.500 0 0 1 2.500 5',
  voltar: 'M20 12H4M10 6l-6 6 6 6',
  avancar: 'M9 5l7 7-7 7',
  escudo: 'M12 3l8 3v6c0 4.500-3.500 7.500-8 9-4.500-1.500-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-4.500',
  alerta: 'M12 4l9 16H3zM12 10v4M12 17v.01',
  qrcode: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M18 18h2v2h-2z',
  imprimir: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
  compartilhar: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  local: 'M12 21s7-6 7-11.500a7 7 0 0 0-14 0C5 15 12 21 12 21ZM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z',
  relogio: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7v5l3 2',
  certo: 'M5 12.500l4.500 4.500L19 7.500',
};

export function Icone({ nome, className = 'h-5 w-5' }: { nome: keyof typeof DESENHOS; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={DESENHOS[nome]} />
    </svg>
  );
}
