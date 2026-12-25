/**
 * Endereço que recebe o ID de registro do ADM no servidor de notificações, por exemplo
 * `https://seu-dominio.com/registrar`. Vazio: o app não envia nada. Não é segredo (vai no pacote).
 */
export const URL_REGISTRO: string = '';

/** Manda o ID ao servidor, a cada abertura do app. Falha só vai ao log. */
export async function enviarRegistro(
  id: string,
  url: string = URL_REGISTRO,
): Promise<void> {
  if (url === '') {
    return;
  }
  try {
    const resposta = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({id}),
    });
    if (!resposta.ok) {
      console.error('[adm] o servidor recusou o registro: ' + resposta.status);
    }
  } catch (e) {
    console.error('[adm] falha ao enviar o registro: ' + String(e));
  }
}
