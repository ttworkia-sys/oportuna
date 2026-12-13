import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { SearchBox } from '../components/search/SearchBox';
import { usePageMeta } from '../lib/seo';

export default function NotFound() {
  usePageMeta('Página não encontrada');
  return (
    <>
    <PageHeader titulo="Página não encontrada">
      <p>O endereço pode estar errado ou a página saiu do ar. Tente buscar:</p>
      <SearchBox />
    </PageHeader>
    <div className="container page nao-encontrada">
      <Link to="/" className="btn btn-secondary">
        Voltar ao início
      </Link>
    </div>
    </>
  );
}
