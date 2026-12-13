import { Moon, Sun } from 'lucide-react';
import { useTema } from '../../lib/tema';

/** Botão do modo escuro. A escolha fica guardada neste navegador. */
export function ThemeToggle() {
  const { escuro, alternar } = useTema();
  return (
    <button type="button" className="icon-btn tema-btn" aria-pressed={escuro} aria-label="Modo escuro" onClick={alternar}>
      {escuro ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />}
    </button>
  );
}
