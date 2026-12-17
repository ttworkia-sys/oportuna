import { lazy } from 'react';
import { Route } from 'react-router-dom';

// Cada tela é carregada só quando a pessoa entra nela (site inicial mais leve).
const Explore = lazy(() => import('../pages/Explore'));
const Detail = lazy(() => import('../pages/Detail'));
const Saved = lazy(() => import('../pages/Saved'));
const Auth = lazy(() => import('../pages/Auth'));
const Profile = lazy(() => import('../pages/Profile'));
const About = lazy(() => import('../pages/About'));
const NotFound = lazy(() => import('../pages/NotFound'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const Calendar = lazy(() => import('../pages/Calendar'));
const Privacy = lazy(() => import('../pages/Privacy'));
const Unsubscribe = lazy(() => import('../pages/Unsubscribe'));
const NovaSenha = lazy(() => import('../pages/NovaSenha'));

export const AppRoutes = (
  <>
    <Route path="explorar" element={<Explore />} />
    <Route path="oportunidade/:slug" element={<Detail />} />
    <Route path="salvos" element={<Saved />} />
    <Route path="entrar" element={<Auth key="entrar" modo="entrar" />} />
    <Route path="criar-conta" element={<Auth key="criar" modo="criar" />} />
    <Route path="esqueci-senha" element={<NovaSenha key="pedir" modo="pedir" />} />
    <Route path="nova-senha" element={<NovaSenha key="trocar" modo="trocar" />} />
    <Route path="perfil" element={<Profile />} />
    <Route path="sobre" element={<About />} />
    <Route path="painel" element={<Dashboard />} />
    <Route path="calendario" element={<Calendar />} />
    <Route path="privacidade" element={<Privacy />} />
    <Route path="descadastrar" element={<Unsubscribe />} />
    <Route path="*" element={<NotFound />} />
  </>
);
