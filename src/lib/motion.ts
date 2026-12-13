import { useEffect, useState } from "react";

/** Tokens de movimento. Use sempre estes valores. */
export const DUR = {
  feedback: 0.1, // 100ms: resposta a toque
  padrao: 0.2, // 200ms: maioria das transições
  painel: 0.3, // 300ms: painéis e gavetas
  max: 0.4, // 400ms: nunca passe disso (exceto o desenho do logo)
  logo: 0.7, // desenho do "O" aberto na entrada
} as const;

export const EASE_OUT = [0.22, 1, 0.36, 1] as const;
export const EASE_IN = [0.4, 0, 1, 1] as const;

/** Entrada sobe 12px com fade. */
export const subir = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: DUR.padrao, ease: EASE_OUT } },
};

/** Coisas que acontecem só uma vez por sessão (ex.: entrada da Home). */
export function primeiraVezNaSessao(chave: string): boolean {
  try {
    const k = `oportuna:visto:${chave}`;
    if (sessionStorage.getItem(k)) return false;
    sessionStorage.setItem(k, '1');
    return true;
  } catch {
    return false;
  }
}

const decisoes = new Map<string, boolean>();

/**
 * `true` só na primeira vez que o componente aparece nesta sessão do navegador.
 * Voltar à página depois não repete a animação.
 */
export function useUmaVezPorSessao(chave: string): boolean {
  const [ativo] = useState(() => {
    if (!decisoes.has(chave)) decisoes.set(chave, primeiraVezNaSessao(chave));
    return decisoes.get(chave) ?? false;
  });
  useEffect(() => {
    decisoes.set(chave, false);
  }, [chave]);
  return ativo;
}
