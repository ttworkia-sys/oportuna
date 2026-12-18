import { MotionConfig } from 'motion/react';
import { HashRouter, Route, Routes } from 'react-router-dom';
import Home from '../pages/Home';
import { Layout } from './Layout';
import { AppRoutes } from './routes';
import { AuthProvider } from './AuthProvider';
import { OportunidadesProvider } from './OportunidadesProvider';
import { SavedProvider } from './SavedProvider';

/**
 * HashRouter: os endereços ficam como /#/explorar. Funciona em qualquer hospedagem.
 * Ao publicar em domínio próprio, dá para trocar por BrowserRouter.
 */
export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <AuthProvider>
          <OportunidadesProvider>
          <SavedProvider>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                {AppRoutes}
              </Route>
            </Routes>
          </SavedProvider>
          </OportunidadesProvider>
        </AuthProvider>
      </HashRouter>
    </MotionConfig>
  );
}
