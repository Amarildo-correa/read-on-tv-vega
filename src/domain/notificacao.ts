/** O que chega do ADM: `notification` tem título e corpo; `data`, pares livres. */
export type MensagemAdm = {
  readonly notification?: Readonly<Record<string, string>> | null;
  readonly data?: Readonly<Record<string, string>> | null;
};

/** Título e corpo da mensagem; se só um veio, ele é o título. Vazios se não há o que mostrar. */
export function partesDaMensagem(mensagem: MensagemAdm): {
  titulo: string;
  corpo: string;
} {
  const de = mensagem.notification ?? {};
  const dados = mensagem.data ?? {};
  const titulo = (de.title ?? dados.title ?? '').trim();
  const corpo = (de.body ?? dados.body ?? '').trim();
  return titulo === '' ? {titulo: corpo, corpo: ''} : {titulo, corpo};
}

/**
 * Segundos do aviso na tela, pedidos no campo `time` da mensagem. `undefined` se não veio ou não é
 * um número positivo.
 */
export function tempoDaMensagem(mensagem: MensagemAdm): number | undefined {
  const segundos = Number(
    mensagem.data?.time ?? mensagem.notification?.time ?? '',
  );
  return Number.isFinite(segundos) && segundos > 0 ? segundos : undefined;
}

/** URL da imagem, do campo `image` da mensagem. `undefined` se não veio ou não é HTTPS. */
export function imagemDaMensagem(mensagem: MensagemAdm): string | undefined {
  const url = (
    mensagem.notification?.image ??
    mensagem.data?.image ??
    ''
  ).trim();
  return url.startsWith('https://') ? url : undefined;
}

/** `id` da matéria a abrir, do campo `materia` de `data`. `undefined` se não veio ou não é número. */
export function materiaDaMensagem(mensagem: MensagemAdm): string | undefined {
  const id = (mensagem.data?.materia ?? '').trim();
  return /^\d+$/.test(id) ? id : undefined;
}

/** Texto do recado na tela do app; vazio se a mensagem não traz nada para mostrar. */
export function textoDaMensagem(mensagem: MensagemAdm): string {
  const {titulo, corpo} = partesDaMensagem(mensagem);
  return [titulo, corpo].filter((t) => t !== '').join(': ');
}
