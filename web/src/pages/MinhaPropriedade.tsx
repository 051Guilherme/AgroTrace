import { Link } from 'react-router-dom';
import { AvisoCarga } from '../components/AvisoCarga';
import { Convite } from '../components/Convite';
import { Icone } from '../components/Icone';
import { Membros, SeloPapel } from '../components/Membros';
import { SeletorPropriedade } from '../components/SeletorPropriedade';
import { SemPropriedade } from '../components/SemPropriedade';
import { Topo } from '../components/Topo';
import { useDados } from '../contexts/DadosContext';

export function MinhaPropriedade() {
  const { propriedades, propriedade } = useDados();
  const dono = propriedade?.papel === 'dono';

  return (
    <>
      <Topo titulo="Minha propriedade" voltar="/" />
      <main className="mx-auto max-w-md space-y-5 px-5 py-6">
        <AvisoCarga />
        {propriedades && !propriedade && <SemPropriedade />}
        <SeletorPropriedade />

        {propriedade && (
          <>
            <section className="cartao p-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="min-w-0 break-words text-xl font-semibold">{propriedade.nome}</h2>
                <SeloPapel papel={propriedade.papel} />
              </div>
              <p className="text-suave">{propriedade.municipio}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-suave">
                <Icone nome="local" />
                Página pública: {propriedade.exibir_localizacao ? 'região aproximada' : 'só o município'}
              </p>
              {dono && (
                <Link to="/propriedade/editar" className="mt-1 inline-block py-2.5 font-semibold text-verde underline">
                  Editar propriedade
                </Link>
              )}
            </section>

            <Membros key={`membros-${propriedade.id}`} propriedade={propriedade} />
            {dono && <Convite key={`convite-${propriedade.id}`} propriedade={propriedade} />}

            <nav className="space-y-3 border-t border-borda pt-5">
              <Link to="/convite" className="botao-claro">
                Entrar com código
              </Link>
              <Link to="/propriedades/nova" className="botao-claro">
                Criar outra propriedade
              </Link>
            </nav>
          </>
        )}
      </main>
    </>
  );
}
