/**
 * Leitura e gravação no navegador (localStorage), com prefixo "oportuna:".
 * Quando houver backend (ex.: Supabase), só os arquivos de services/ mudam.
 */
const PREFIXO = 'oportuna:';

export function ler<T>(chave: string, padrao: T): T {
  try {
    const bruto = localStorage.getItem(PREFIXO + chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

export function gravar<T>(chave: string, valor: T): void {
  try {
    localStorage.setItem(PREFIXO + chave, JSON.stringify(valor));
  } catch {
    /* navegador sem espaço ou bloqueado: segue sem salvar */
  }
}

export function remover(chave: string): void {
  try {
    localStorage.removeItem(PREFIXO + chave);
  } catch {
    /* ignora */
  }
}

/** Apaga tudo o que a Oportuna guardou neste navegador (contas, salvos, preferências). */
export function apagarTudo(): void {
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(PREFIXO))
      .forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignora */
  }
}
