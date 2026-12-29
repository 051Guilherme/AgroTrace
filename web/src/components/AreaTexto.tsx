import { TextareaHTMLAttributes, useId } from 'react';

export function AreaTexto({ rotulo, ...area }: TextareaHTMLAttributes<HTMLTextAreaElement> & { rotulo: string }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-suave">
        {rotulo}
      </label>
      <textarea
        id={id}
        rows={3}
        maxLength={500}
        className="w-full rounded-xl border border-borda bg-white px-3.5 py-3 text-base outline-none focus:border-verde focus:ring-1 focus:ring-verde"
        {...area}
      />
    </div>
  );
}
