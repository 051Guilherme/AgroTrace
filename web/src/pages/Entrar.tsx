import { Link } from 'react-router-dom';
import { Campo } from '../components/Campo';
import { TelaAcesso } from '../components/TelaAcesso';

export function Entrar() {
  return (
    <TelaAcesso
      titulo="Entrar"
      botao="Entrar"
      rota="/auth/login"
      rodape={
        <>
          Ainda não tem conta?{' '}
          <Link to="/criar-conta" className="inline-block py-2.5 font-semibold text-verde underline">
            Cadastre-se
          </Link>
        </>
      }
    >
      <Campo rotulo="E-mail" icone="email" name="email" type="email" autoComplete="email" />
      <Campo rotulo="Senha" icone="cadeado" name="senha" type="password" autoComplete="current-password" />
    </TelaAcesso>
  );
}
