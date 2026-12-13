import { motion } from 'motion/react';
import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { BottomNav } from '../components/layout/BottomNav';
import { Footer } from '../components/layout/Footer';
import { SkipLink } from '../components/layout/SkipLink';
import { TopBar } from '../components/layout/TopBar';
import { CookieBanner } from '../components/ui/CookieBanner';
import { PageSkeleton } from '../components/ui/Skeleton';
import { EASE_OUT, useUmaVezPorSessao } from '../lib/motion';
import { useAvisosDoNavegador } from './useAlertas';

export function Layout() {
  const { pathname, key } = useLocation();
  const desenharLogo = useUmaVezPorSessao('logo');
  // A primeira página carregada tem key "default": ela aparece sem fade (melhor LCP).
  const primeiraPagina = key === 'default';
  useAvisosDoNavegador();

  // Ao trocar de página, volta ao topo (mudar só os filtros não rola a tela).
  const rotaAnterior = useRef(pathname);
  useEffect(() => {
    if (rotaAnterior.current === pathname) return;
    rotaAnterior.current = pathname;
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <SkipLink />
      <TopBar desenharLogo={desenharLogo} />
      <main id="conteudo" tabIndex={-1}>
        {/* Troca de página: só fade de entrada (180ms), sem tela em branco. */}
        <motion.div
          key={pathname}
          initial={primeiraPagina ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.18, ease: EASE_OUT }}
        >
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </motion.div>
      </main>
      <Footer />
      <BottomNav />
      <CookieBanner />
    </>
  );
}

