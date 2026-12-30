import { Navigate, Route, Routes } from 'react-router-dom';
import { DadosProvider } from './contexts/DadosContext';
import { useSessao } from './contexts/SessaoContext';
import { Usuario } from './types';
import { CriarConta } from './pages/CriarConta';
import { EditarPropriedade } from './pages/EditarPropriedade';
import { Entrar } from './pages/Entrar';
import { EntrarComCodigo } from './pages/EntrarComCodigo';
import { EtiquetaQr } from './pages/EtiquetaQr';
import { LoteHistorico } from './pages/LoteHistorico';
import { Envio } from './pages/Envio';
import { MeusLotes } from './pages/MeusLotes';
import { MinhaPropriedade } from './pages/MinhaPropriedade';
import { NovaPropriedade } from './pages/NovaPropriedade';
import { NovoLote } from './pages/NovoLote';
import { NovoTalhao } from './pages/NovoTalhao';
import { PaginaPublica } from './pages/PaginaPublica';
import { RegistrarManejo } from './pages/RegistrarManejo';

function RotasDeAcesso() {
  return (
    <Routes>
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/criar-conta" element={<CriarConta />} />
      <Route path="*" element={<Navigate to="/entrar" replace />} />
    </Routes>
  );
}

function RotasDoProdutor({ usuario }: { usuario: Usuario }) {
  return (
    <DadosProvider usuario={usuario}>
      <Routes>
        <Route path="/" element={<MeusLotes />} />
        <Route path="/lotes/novo" element={<NovoLote />} />
        <Route path="/talhoes/novo" element={<NovoTalhao />} />
        <Route path="/lotes/:uuid" element={<LoteHistorico />} />
        <Route path="/lotes/:uuid/etiqueta" element={<EtiquetaQr />} />
        <Route path="/lotes/:uuid/manejo" element={<RegistrarManejo />} />
        <Route path="/lotes/:uuid/corrigir/:evento" element={<RegistrarManejo />} />
        <Route path="/propriedade" element={<MinhaPropriedade />} />
        <Route path="/propriedade/editar" element={<EditarPropriedade />} />
        <Route path="/propriedades/nova" element={<NovaPropriedade />} />
        <Route path="/envio" element={<Envio />} />
        <Route path="/convite" element={<EntrarComCodigo />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </DadosProvider>
  );
}

export function App() {
  const { sessao } = useSessao();

  return (
    <Routes>
      <Route path="/l/:token" element={<PaginaPublica />} />
      <Route path="*" element={sessao ? <RotasDoProdutor usuario={sessao.usuario} /> : <RotasDeAcesso />} />
    </Routes>
  );
}
