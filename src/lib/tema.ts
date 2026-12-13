import { useCallback, useEffect, useState } from 'react';
import { gravarTema, lerTema, type TemaPref } from '../services/preferencias';

const COR_BARRA = { claro: '#19365B', escuro: '#0F1A28' };

function sistemaEscuro(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function resolverTema(pref: TemaPref): 'claro' | 'escuro' {
  if (pref === 'sistema') return sistemaEscuro() ? 'escuro' : 'claro';
  return pref;
}

export function aplicarTema(pref: TemaPref): void {
  const tema = resolverTema(pref);
  const raiz = document.documentElement;
  if (tema === 'escuro') raiz.dataset.tema = 'escuro';
  else delete raiz.dataset.tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', COR_BARRA[tema]);
}

/** Tema atual e função para alternar entre claro e escuro (a escolha fica guardada). */
export function useTema() {
  const [pref, setPref] = useState<TemaPref>(lerTema);
  const [, forcar] = useState(0);

  useEffect(() => {
    aplicarTema(pref);
    if (pref !== 'sistema' || typeof matchMedia !== 'function') return;
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const mudou = () => {
      aplicarTema('sistema');
      forcar((n) => n + 1);
    };
    mq.addEventListener('change', mudou);
    return () => mq.removeEventListener('change', mudou);
  }, [pref]);

  const escuro = resolverTema(pref) === 'escuro';
  const alternar = useCallback(() => {
    const nova: TemaPref = escuro ? 'claro' : 'escuro';
    gravarTema(nova);
    setPref(nova);
  }, [escuro]);

  return { escuro, alternar };
}
