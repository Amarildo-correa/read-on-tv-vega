/**
 * Código de diagnóstico de "Relatar um problema": vai no QR e pode ser digitado no site
 * (`web/relatar/`), que o decifra sem servidor. Formato `VVV-MMM`:
 * - `VVV`: cada parte da versão em base 36 (0.1.0 → `010`);
 * - `MMM`: em hexadecimal, os feeds que falharam na carga (bit i = `FEEDS[i]`), ou `---` se a
 *   carga ainda não terminou.
 * Mudou o formato ou a ordem de `FEEDS`: mude também `web/relatar/script.js` (há teste).
 */

/** Dígitos da máscara: 12 feeds, 3 dígitos hexadecimais. */
const DIGITOS = 3;

export const SEM_CARGA = '-'.repeat(DIGITOS);

export function codigoDiagnostico(
  versao: string,
  falhas: boolean[] | null,
): string {
  const v = versao
    .split('.')
    .map((n) => Number(n).toString(36))
    .join('')
    .toUpperCase();
  if (!falhas) {
    return `${v}-${SEM_CARGA}`;
  }
  const mascara = falhas.reduce((m, f, i) => (f ? m | (1 << i) : m), 0);
  return `${v}-${mascara.toString(16).toUpperCase().padStart(DIGITOS, '0')}`;
}

/** O estado da carga em uma frase. */
export function descreverCarga(falhas: boolean[] | null): string {
  if (!falhas) {
    return 'As notícias ainda não carregaram.';
  }
  const n = falhas.filter(Boolean).length;
  if (n === 0) {
    return 'Todas as editorias carregaram.';
  }
  if (n === falhas.length) {
    return 'Nenhuma editoria carregou.';
  }
  return `${n} de ${falhas.length} editorias não carregaram.`;
}

/** Troca cada `{nome}` do texto pelo valor; nome sem valor fica como está. */
export const preencher = (
  texto: string,
  valores: Record<string, string>,
): string => texto.replace(/\{(\w+)\}/g, (todo, nome) => valores[nome] ?? todo);
