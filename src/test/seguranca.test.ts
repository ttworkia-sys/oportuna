/// <reference types="node" />
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const raiz = new URL('../../', import.meta.url);
const ler = (arquivo: string) => readFileSync(new URL(arquivo, raiz), 'utf8');

describe('cabeçalhos de segurança', () => {
  const scripts = [...ler('index.html').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const hashes = scripts.map((s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`);

  it('a CSP permite exatamente o script embutido do index.html', () => {
    expect(scripts).toHaveLength(1);
    expect(ler('public/_headers')).toContain(hashes[0]);
    expect(ler('vercel.json')).toContain(hashes[0]);
  });
  it('a CSP bloqueia molduras e objetos', () => {
    const headers = ler('public/_headers');
    expect(headers).toContain("frame-ancestors 'none'");
    expect(headers).toContain("object-src 'none'");
  });
});
