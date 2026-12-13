/** Atalho de teclado: primeiro Tab da página leva direto ao conteúdo. */
export function SkipLink() {
  return (
    <a
      href="#conteudo"
      className="skip-link"
      onClick={(e) => {
        // O endereço usa "#" para as rotas, então movemos o foco manualmente.
        e.preventDefault();
        const main = document.getElementById('conteudo');
        main?.focus();
        main?.scrollIntoView();
      }}
    >
      Pular para o conteúdo
    </a>
  );
}
