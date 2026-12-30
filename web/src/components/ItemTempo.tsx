import { ReactNode } from 'react';
import { formatarData } from '../services/formato';

interface Props {
  numero: number;
  titulo: string;
  data: string;
  descricao: string | null;
  quantidade: number | null;
  unidade: string | null;
  motivo: string | null;
  corrigido: boolean;
  pendente?: boolean;
  children?: ReactNode;
}

export function ItemTempo({ numero, titulo, data, descricao, quantidade, unidade, motivo, corrigido, pendente, children }: Props) {
  const Valor = corrigido ? 'del' : 'strong';
  return (
    <li className="group flex gap-3">
      <div className="flex flex-col items-center">
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full text-sm font-semibold text-white ${pendente ? 'bg-pendente' : 'bg-verde'}`}
        >
          {numero}
        </span>
        <span className="w-0.5 grow bg-borda group-last:hidden" />
      </div>
      <article className="cartao mb-4 min-w-0 grow p-4">
        <div className="flex items-start justify-between gap-3">
          <h3 className="min-w-0 font-semibold">{titulo}</h3>
          <time dateTime={data} className="shrink-0 text-sm text-suave">
            {formatarData(data)}
          </time>
        </div>
        {descricao && <p className="mt-1 break-words">{descricao}</p>}
        {quantidade !== null && (
          <p className="mt-1">
            Quantidade:{' '}
            <Valor>
              {quantidade.toLocaleString('pt-BR', { maximumFractionDigits: 20 })} {unidade}
            </Valor>
          </p>
        )}
        {motivo && <p className="mt-1 break-words text-sm text-suave">Motivo: {motivo}</p>}
        {children}
      </article>
    </li>
  );
}
