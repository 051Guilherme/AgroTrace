import { InputHTMLAttributes, useId } from 'react';
import { Icone } from './Icone';

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  rotulo: string;
  icone?: 'email' | 'cadeado' | 'pessoa';
  ajuda?: string;
}

export function Campo({ rotulo, icone, ajuda, ...input }: Props) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-suave">
        {rotulo}
      </label>
      <div className="flex min-h-12 items-center gap-2.5 rounded-xl border border-borda bg-white px-3.5 text-suave focus-within:border-verde focus-within:ring-1 focus-within:ring-verde">
        {icone && <Icone nome={icone} />}
        <input
          id={id}
          required
          aria-describedby={ajuda ? `${id}-ajuda` : undefined}
          className="min-h-12 w-full min-w-0 bg-transparent text-base text-texto outline-none"
          {...input}
        />
      </div>
      {ajuda && (
        <p id={`${id}-ajuda`} className="mt-1 text-sm text-suave">
          {ajuda}
        </p>
      )}
    </div>
  );
}
