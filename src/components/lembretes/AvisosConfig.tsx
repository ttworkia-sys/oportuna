import { useEffect, useState } from 'react';
import { lerPreferencias, salvarPreferencias, type Preferencias } from '../../services/lembretes';
import { desligarPush, estadoPush, ligarPush, type EstadoPush } from '../../services/push';

const TEXTO_PUSH: Partial<Record<EstadoPush, string>> = {
  indisponivel: 'Este navegador não recebe notificações. Os avisos chegam por e-mail.',
  'iphone-instalar':
    'No iPhone, toque em Compartilhar e em "Adicionar à Tela de Início". Depois abra a Oportuna pelo ícone e ligue aqui.',
  bloqueado: 'As notificações estão bloqueadas para este site. Libere nas configurações do navegador e volte aqui.',
};

/** Liga e desliga os avisos da conta: e-mail (geral) e notificações neste aparelho. */
export function AvisosConfig({ userId }: { userId: string }) {
  const [prefs, setPrefs] = useState<Preferencias | null>(null);
  const [push, setPush] = useState<EstadoPush | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    lerPreferencias()
      .then((p) => ativo && setPrefs(p))
      .catch((e: Error) => ativo && setErro(e.message));
    estadoPush().then((s) => ativo && setPush(s));
    return () => {
      ativo = false;
    };
  }, []);

  const mudarEmail = async (ligado: boolean) => {
    if (!prefs) return;
    setOcupado(true);
    setErro('');
    try {
      const novo = { ...prefs, email: ligado };
      await salvarPreferencias(userId, novo);
      setPrefs(novo);
      setMensagem(ligado ? 'Avisos por e-mail ligados.' : 'Avisos por e-mail desligados.');
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };

  const mudarPush = async (ligado: boolean) => {
    setOcupado(true);
    setErro('');
    try {
      if (ligado) {
        const r = await ligarPush();
        if (!r.ok) setErro(r.erro);
        else setMensagem('Pronto: este aparelho vai receber os avisos.');
      } else {
        await desligarPush();
        setMensagem('Este aparelho não vai mais receber notificações.');
      }
    } catch {
      setErro('Não foi possível mudar as notificações agora. Tente de novo.');
    } finally {
      setPush(await estadoPush());
      setOcupado(false);
    }
  };

  const pushDisponivel = push === 'ligado' || push === 'desligado';

  return (
    <section className="avisos-config" aria-labelledby="avisos-titulo" id="avisos">
      <h2 id="avisos-titulo" className="secao-titulo">
        Avisos dos lembretes
      </h2>
      <p className="campo-dica">
        Os avisos saem às 8h (horário de Brasília) nos dias que você escolher em cada lembrete do Calendário.
      </p>

      <label className="interruptor">
        <input
          type="checkbox"
          role="switch"
          checked={prefs?.email ?? true}
          disabled={!prefs || ocupado}
          onChange={(e) => mudarEmail(e.target.checked)}
        />
        Avisos por e-mail
      </label>

      <label className="interruptor">
        <input
          type="checkbox"
          role="switch"
          checked={push === 'ligado'}
          disabled={!pushDisponivel || ocupado}
          onChange={(e) => mudarPush(e.target.checked)}
        />
        Notificações neste aparelho
      </label>
      {push && TEXTO_PUSH[push] && <p className="campo-dica">{TEXTO_PUSH[push]}</p>}

      <p className="campo-dica" role="status">
        {mensagem}
      </p>
      {erro && (
        <p className="alerta-erro" role="alert">
          {erro}
        </p>
      )}
    </section>
  );
}
