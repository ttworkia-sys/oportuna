import { describe, expect, it } from 'vitest';
import { CATEGORIAS } from './categorias';
import { OPORTUNIDADES } from './oportunidades';

const DATA = /^\d{4}-\d{2}-\d{2}$/;

describe('dados das oportunidades', () => {
  it('ids e slugs são únicos', () => {
    expect(new Set(OPORTUNIDADES.map((o) => o.id)).size).toBe(OPORTUNIDADES.length);
    expect(new Set(OPORTUNIDADES.map((o) => o.slug)).size).toBe(OPORTUNIDADES.length);
  });
  it.each(OPORTUNIDADES.map((o) => [o.slug, o] as const))('%s está completa e coerente', (_, o) => {
    expect(CATEGORIAS.some((c) => c.id === o.categoria)).toBe(true);
    expect(o.linkOficial).toMatch(/^https:\/\//);
    expect(o.titulo.trim()).not.toBe('');
    for (const d of [o.inscricaoInicio, o.inscricaoFim, o.verificadoEm]) if (d) expect(d).toMatch(DATA);
    if (o.inscricaoInicio && o.inscricaoFim) expect(o.inscricaoInicio <= o.inscricaoFim).toBe(true);
  });
});
