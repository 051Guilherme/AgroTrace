export async function compartilhar(nome: 'Link' | 'Código', texto: string, dados: ShareData) {
  try {
    if (navigator.share) {
      await navigator.share(dados);
      return null;
    }
    await navigator.clipboard.writeText(texto);
    return `${nome} copiado.`;
  } catch (falha) {
    if (falha instanceof DOMException && falha.name === 'AbortError') {
      return null;
    }
    return `Não foi possível compartilhar. Copie o ${nome.toLowerCase()} acima.`;
  }
}
