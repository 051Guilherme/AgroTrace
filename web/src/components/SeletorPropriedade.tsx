import { useDados } from '../contexts/DadosContext';

export function SeletorPropriedade() {
  const { propriedades, propriedade, escolher } = useDados();
  if (!propriedades || propriedades.length < 2) {
    return null;
  }
  return (
    <label className="block text-sm font-semibold text-suave">
      Propriedade
      <select
        value={propriedade?.id}
        onChange={(evento) => escolher(Number(evento.target.value))}
        className="mt-1.5 min-h-12 w-full rounded-xl border border-borda bg-white px-3 text-base font-normal text-texto"
      >
        {propriedades.map((item) => (
          <option key={item.id} value={item.id}>
            {item.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
