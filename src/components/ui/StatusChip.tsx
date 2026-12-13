import type { Status } from '../../data/oportunidades';
import { STATUS_NOME } from '../../lib/dates';

/** Única peça com cor de status: Aberta (verde), Em breve (âmbar), Encerrada (cinza). */
export function StatusChip({ status }: { status: Status }) {
  return <span className={`status-chip status-${status}`}>{STATUS_NOME[status]}</span>;
}
