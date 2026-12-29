export function MensagemErro({ texto }: { texto: string | null }) {
  if (!texto) {
    return null;
  }
  return (
    <p role="alert" className="rounded-xl bg-erro/10 px-3.5 py-2.5 text-sm font-medium text-erro">
      {texto}
    </p>
  );
}
