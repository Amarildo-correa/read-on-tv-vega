/**
 * A Inter não vai no pacote: na 1ª abertura vem da CDN e fica nos dados do app. É o que o
 * `loadAsync` do expo-font faz (baixar e `registerTypeface`), aqui pelo `foco-nativo`.
 */
import {FocoNativo} from '@amazon-devices/foco-nativo';
import {fonte} from '../theme/tokens';

// Commit fixo: o arquivo nunca muda, mesmo que o repositório mude.
export const CDN =
  'https://cdn.jsdelivr.net/gh/Amarildo-correa/read-on-tv-vega@e46143a/assets/fonts/';

function emBase64(blob: Blob): Promise<string> {
  return new Promise((resolver, rejeitar) => {
    const leitor = new FileReader();
    // `data:<tipo>;base64,<dados>`
    leitor.onload = () => resolver(String(leitor.result).split(',')[1] ?? '');
    leitor.onerror = () => rejeitar(leitor.error);
    leitor.readAsDataURL(blob);
  });
}

async function preparar(nome: string): Promise<void> {
  if (FocoNativo.registrarFonte(nome)) {
    return; // já está nos dados
  }
  const resposta = await fetch(`${CDN}${nome}.ttf`);
  if (!resposta.ok) {
    throw new Error(`${nome}: HTTP ${resposta.status}`);
  }
  const dados = await emBase64(await resposta.blob());
  if (!FocoNativo.guardarFonte(nome, dados)) {
    throw new Error(`${nome}: não foi possível guardar`);
  }
  console.log(`[fontes] ${nome} baixada e guardada`);
}

/** Deixa as famílias de `fonte` prontas. A que falhar fica com a do sistema. */
export async function prepararFontes(): Promise<void> {
  await Promise.all(
    Object.values(fonte).map((nome) =>
      preparar(nome).catch((e) => console.error('[fontes] ' + String(e))),
    ),
  );
}
