import { Link } from 'react-router-dom';

export function SemPropriedade() {
  return (
    <div className="cartao mt-4 space-y-3 p-4">
      <p>Você ainda não participa de nenhuma propriedade. Crie a sua ou entre em uma com o código do convite.</p>
      <Link to="/propriedades/nova" className="botao">
        Criar propriedade
      </Link>
      <Link to="/convite" className="botao-claro">
        Entrar com código
      </Link>
    </div>
  );
}
