import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import * as auth from '../services/auth';
import { salvarPerfil, type Perfil } from '../services/profile';
import { registrarMudancaPerfil, sincronizarPerfil } from '../services/sincronizar';

interface AuthCtx {
  /** Perfil de quem entrou, ou null para visitante. */
  usuario: Perfil | null;
  /** Ainda lendo a sessão salva (só no primeiro instante). */
  carregando: boolean;
  /** Dono dos dados salvos: id da conta ou 'guest'. */
  dono: string;
  entrar: (email: string, senha: string) => Promise<auth.ResultadoAuth>;
  criarConta: (nome: string, email: string, senha: string) => Promise<auth.ResultadoAuth>;
  sair: () => Promise<void>;
  atualizarPerfil: (p: Perfil) => Promise<void>;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Perfil | null>(null);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    auth.usuarioAtual().then((u) => {
      if (!ativo) return;
      setUsuario(u);
      setCarregando(false);
    });
    // Conta de verdade: acompanha a entrada pelo link do e-mail e a saída em outra aba.
    const parar = auth.observarConta((u) => {
      if (ativo) setUsuario(u);
    });
    return () => {
      ativo = false;
      parar();
    };
  }, []);

  // Conta de verdade: traz o perfil guardado na conta (vale para outro aparelho também).
  const idConta = usuario?.id;
  const emailConta = usuario?.email ?? '';
  useEffect(() => {
    if (!idConta) return;
    let ativo = true;
    sincronizarPerfil(idConta, emailConta).then((p) => {
      if (ativo && p) setUsuario((atual) => (atual?.id === p.id ? p : atual));
    });
    return () => {
      ativo = false;
    };
  }, [idConta, emailConta]);

  const entrar = useCallback(async (email: string, senha: string) => {
    const r = await auth.entrar(email, senha);
    if (r.ok === true) setUsuario(r.perfil);
    return r;
  }, []);

  const criarConta = useCallback(async (nome: string, email: string, senha: string) => {
    const r = await auth.criarConta(nome, email, senha);
    if (r.ok === true) setUsuario(r.perfil);
    return r;
  }, []);

  const sair = useCallback(async () => {
    await auth.sair();
    setUsuario(null);
  }, []);

  const atualizarPerfil = useCallback(async (p: Perfil) => {
    const salvo = await salvarPerfil(p);
    registrarMudancaPerfil(salvo);
    setUsuario(salvo);
  }, []);

  const valor = useMemo<AuthCtx>(
    () => ({
      usuario,
      carregando,
      dono: usuario?.id ?? auth.VISITANTE,
      entrar,
      criarConta,
      sair,
      atualizarPerfil,
    }),
    [usuario, carregando, entrar, criarConta, sair, atualizarPerfil],
  );

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useAuth precisa estar dentro de <AuthProvider>');
  return c;
}
