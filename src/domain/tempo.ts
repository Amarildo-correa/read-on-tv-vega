/**
 * Tempo relativo da linha de apoio:
 * `agora` (< 1 min), `há N min` (< 60 min), `há N h` (< 24 h), `ontem` (< 48 h), depois `dd/mm`.
 * Data inválida ou no futuro → texto vazio.
 */
const doisDigitos = (n: number): string => (n < 10 ? '0' + n : String(n));

export function tempoRelativo(instante: number, agora: number = Date.now()): string {
  const min = Math.round((agora - instante) / 60000);
  if (!isFinite(min) || min < 0) {
    return '';
  }
  if (min < 1) {
    return 'agora';
  }
  if (min < 60) {
    return `há ${min} min`;
  }
  const h = Math.floor(min / 60);
  if (h < 24) {
    return `há ${h} h`;
  }
  if (h < 48) {
    return 'ontem';
  }
  const d = new Date(instante);
  return `${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`;
}
