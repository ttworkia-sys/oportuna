import { useEffect } from 'react';
import { SITE } from '../config/site';

/** Define título e descrição da página (aba do navegador e buscadores). */
export function usePageMeta(titulo: string | null, descricao: string = SITE.descricao) {
  useEffect(() => {
    document.title = titulo ? `${titulo} | ${SITE.nome}` : `${SITE.nome}: ${SITE.lema.toLowerCase()}`;
    const set = (sel: string, valor: string) => document.querySelector(sel)?.setAttribute('content', valor);
    set('meta[name="description"]', descricao);
    set('meta[property="og:title"]', document.title);
    set('meta[property="og:description"]', descricao);
  }, [titulo, descricao]);
}
