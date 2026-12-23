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

/** Texto do recado na tela do app; vazio se a mensagem não traz nada para mostrar. */
export function textoDaMensagem(mensagem: MensagemAdm): string {
  const {titulo, corpo} = partesDaMensagem(mensagem);
  return [titulo, corpo].filter((t) => t !== '').join(': ');
}
