import { Link } from 'react-router-dom';
import { Campo } from '../components/Campo';
import { TelaAcesso } from '../components/TelaAcesso';

export function CriarConta() {
  return (
    <TelaAcesso
      titulo="Criar conta"
      botao="Criar conta"
      rota="/auth/cadastro"
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="inline-block py-2.5 font-semibold text-verde underline">
            Entrar
          </Link>
        </>
      }
    >
      <Campo rotulo="Nome" icone="pessoa" name="nome" autoComplete="name" minLength={2} maxLength={120} />
      <Campo rotulo="E-mail" icone="email" name="email" type="email" autoComplete="email" maxLength={160} />
      <Campo
        rotulo="Senha"
        icone="cadeado"
        name="senha"
        type="password"
        autoComplete="new-password"
        minLength={8}
        maxLength={72}
        ajuda="Pelo menos 8 caracteres."
      />
    </TelaAcesso>
  );
}
