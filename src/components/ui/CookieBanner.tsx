import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isoDe } from '../../lib/calendario';
import { DUR, EASE_OUT } from '../../lib/motion';
import { gravarConsentimento, lerConsentimento } from '../../services/preferencias';
import { temServidor } from '../../services/servidor';

/** Aviso de cookies e armazenamento. Aparece até a pessoa aceitar. */
export function CookieBanner() {
  const [aberto, setAberto] = useState(() => lerConsentimento() === null);
  return (
    <AnimatePresence>
      {aberto && (
        <motion.section
          className="cookies"
          aria-labelledby="cookies-titulo"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0, transition: { duration: DUR.painel, ease: EASE_OUT } }}
          exit={{ opacity: 0, transition: { duration: DUR.feedback } }}
        >
          <h2 id="cookies-titulo" className="sr-only">
            Aviso de cookies
          </h2>
          <p>
            {temServidor
              ? 'Usamos o armazenamento do seu navegador para manter você conectado e guardar suas preferências. Não usamos cookies de propaganda nem de rastreamento.'
              : 'Usamos só o armazenamento do seu navegador para guardar seus salvos, sua conta e suas preferências. Não usamos cookies de propaganda nem de rastreamento.'}
          </p>
          <div className="cookies-acoes">
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                gravarConsentimento(isoDe(new Date()));
                setAberto(false);
              }}
            >
              Aceitar
            </button>
            <Link to="/privacidade" className="link-forte">
              Ler a política de privacidade
            </Link>
          </div>
        </motion.section>
      )}
    </AnimatePresence>
  );
}
