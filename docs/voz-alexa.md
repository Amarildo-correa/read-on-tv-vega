# Comando de voz no Fire TV

**Situação em 2026-12-23:** o app recebe e atende os pedidos do Content Launcher, o canal que a Alexa e a busca do Fire TV usam
para abrir conteúdo. Isso foi testado só com pedidos simulados. A Alexa de verdade ainda não os envia ao Read on TV, porque
falta o Partner ID da Amazon. A gravação da fala está desligada no app (`GRAVACAO_DE_VOZ = false`, em `src/app/voz.ts`).

Aparelho dos testes: Fire TV Stick, Vega OS 2.1, build Release. O Content Launcher não funciona no VVD.

## O que foi testado

Pedidos enviados pelo `kcp-cli-v2`, a ferramenta da Amazon que já vem no Stick:

| Pedido | Resultado |
|---|---|
| Abrir uma notícia pelo id | abriu a notícia certa |
| Procurar "economia" | lista de resultados (na época, numa aba; hoje, na Busca) |
| Procurar algo que não existe | recado "Nenhuma notícia encontrada" |
| Procurar com o app em segundo plano | o app veio para a frente com os resultados |
| Ler o Account Login, com o app aberto | `Logged In: true` |
| Procurar "Ambiente" e "brasil", com a Busca atual | pedido aceito; "Ambiente" conferido na TV: título e cartões |
| "Esportes" com `--auto-play` | o app recebeu "abrir"; como várias combinam, mostrou a Busca com os cartões |

O deep link `readontv://search?q=economia` abriu a Busca com os resultados, com o app aberto e também com o YouTube na frente e o
app já encerrado pelo sistema.

## O que falta testar

| Caso | O que falta |
|---|---|
| Pedido durante a abertura do app | o app o recebeu: falta ver o resultado na tela |
| Fala transcrita | a fala chegou inteira ao PC e virou "Procure notícias de econômica.", mas levou 15 s: a busca do Fire TV já tinha coberto o app, e nada abriu. Falta o PC abrir o app pelo deep link e a transcrição melhorar |
| Navegação por voz na tela | reiniciar o Stick e falar; não se sabe se aceita português |
| Content Launcher com o app fechado | só com a Alexa de verdade: o `kcp-cli-v2` precisa do app em execução |
| Abrir pelo título (`--auto-play` e uma só matéria) | coberto só pelos testes automáticos; falta ver na TV |
| Account Login com a tela fechada | o serviço existe, mas só foi consultado com o app aberto |

## Partner ID

Só a Amazon o fornece, junto com a integração de catálogo, aberta a parceiros selecionados. Não achamos ID público de teste na
documentação. O catálogo é de vídeo (filmes, séries, canais, eventos), e o Read on TV é de notícias em texto: a aprovação é
improvável.

- O `partner-id = "readontv_dev"` do `manifest.toml` é um marcador nosso. Basta para o `kcp-cli-v2`, mas a Amazon não o conhece.
- Não use o ID de outra empresa.
- Para pedir um: https://developer.amazon.com/support. Com ele, troque o marcador e use como `amzn_id` do catálogo o `id` da
  matéria (o número do `guid`).

## Os três caminhos da voz

| Caminho | Precisa de Partner ID? | Limite |
|---|---|---|
| **Content Launcher:** a Alexa manda o pedido ao app | sim, e de catálogo | hoje, só simulado |
| **Fala transcrita:** o app grava o botão da Alexa e o PC transcreve | não | só em desenvolvimento, com o app aberto |
| **Navegação na tela:** "Alexa, selecione ..." (categoria `kva`) | não | só declarada no manifesto |

## Como o app atende um pedido

O Content Launcher e a fala transcrita viram o mesmo `Pedido`:

- **id de uma matéria da lista**, ou "abrir" com uma só encontrada: abre a Matéria;
- **"procurar"**, ou várias encontradas: a Busca, com o texto pedido no título e os cartões por cima do teclado; o Voltar retorna ao teclado (também por `readontv://search?q=...`);
- **nada encontrado**: recado.

A procura olha o título e a editoria das matérias já carregadas, sem diferenciar acentos, maiúsculas e plural.

| Arquivo | Papel |
|---|---|
| `src/app/lancador.ts` | recebe o pedido do Content Launcher e informa o Account Login |
| `src/app/voz.ts` | grava a fala e recebe a transcrição |
| `src/domain/pedido.ts` | entende o pedido e acha as matérias (funções puras; testes em `test/pedido.spec.ts`) |
| `src/app/pedidos.ts` | guarda o pedido até a navegação existir e o atende |
| `src/components/busca/Resultados.tsx` | mostra, na Busca, as matérias achadas |
| `src/services/contaFireTv.ts` | Account Login: sempre "conectado", porque o app não tem cadastro |
| `service.js` | serviço sem tela que responde o Account Login ao sistema |

## Testar com o `kcp-cli-v2`

O app tem de estar instalado pelo PC (sideload) e em execução, mesmo que em segundo plano.

`--auto-play` não leva valor: presente, o app recebe `autoPlay: true` ("abrir"); ausente, `false` ("procurar"). Escrever
`--auto-play false` ou `--auto-play=false` dá erro.

```bash
source ~/vega/env
D="<IP>:5555"; C=com.readontv.vega.main

# Account Login
vega exec vda -s $D shell -c $C kcp-cli-v2 account-login read-status --pkg-id com.readontv.vega

# Procurar. O comando vai pela entrada padrão, senão as aspas do JSON se perdem.
printf '%s\nexit\n' "kcp-cli-v2 content-launcher launch --package-id com.readontv.vega --content-search \
'{\"parameter_list\":[{\"param_type\":13,\"value\":\"economia\",\"external_id_list\":[]}]}'" \
  | vega exec vda -s $D shell -c $C

# Abrir pelo id: troque o número pelo guid de uma notícia atual.
printf '%s\nexit\n' "kcp-cli-v2 content-launcher launch --package-id com.readontv.vega --auto-play --content-search \
'{\"parameter_list\":[{\"param_type\":13,\"value\":\"\",\"external_id_list\":[{\"name\":\"amzn_id\",\"value\":\"1713200\"}]}]}'" \
  | vega exec vda -s $D shell -c $C
```

| Mensagem | Causa |
|---|---|
| `No running instances` ou `no chroot directory found` | o app não está em execução: abra-o |
| `command status 126` | o pedido saiu do shell de outro app, e o sistema o recusou |

## Testar pelo deep link

Um só comando, que abre o app se ele estiver fechado. Não passa pelo Content Launcher: testa o que vem depois de o app
receber o pedido. Espaços viram `%20`.

```bash
vega exec vda -s $D shell "vmsgr send 'readontv://search?q=meio%20ambiente'"
vega exec vda -s $D shell "vmsgr send 'readontv://materia?id=1713200'"
```

## Testar com a voz

**Fala transcrita**

1. Troque `GRAVACAO_DE_VOZ` para `true` em `src/app/voz.ts`, compile e instale.
2. Ligue o servidor de transcrição no PC e confira com `systemctl --user is-active servidor-voz`:
   `systemd-run --user --unit=servidor-voz --collect ~/gravacoes-voz/venv/bin/python -I ~/gravacoes-voz/servidor.py`
3. Encaminhe a porta: `vega device start-port-forwarding -d <IP>:5555 --port 8099 --forward false`.
4. Abra o app e aceite a permissão do microfone, que aparece após 6 s. Cada instalação a apaga.
5. Segure o botão da Alexa e diga "procure notícias de economia" ou "abra a notícia sobre o Pix".

O app só age se a frase começar com um verbo (abrir, ler, procurar, buscar, mostrar...) seguido de "notícia", "matéria" ou
"reportagem". O resto ele ignora, para não reagir a "abra a Netflix". A Alexa também ouve e responde.
Ela também age por conta própria: no teste de "procure notícias de economia", saiu do app e abriu a busca do Fire TV.

No Stick de teste, essa busca mostra um código (`AAAAAQ...==`) no lugar da frase, e o YouTube, aberto por ela, pesquisa
`$$$query$$$`. Acontece também com a gravação desligada e na tela inicial. A causa não foi encontrada.

A gravação não serve para produção: depende do PC de desenvolvimento e deduz o botão da Alexa pela perda do foco.

**Navegação na tela:** reinicie o Stick depois de instalar (exigência da Amazon), abra o app e diga "Alexa, selecione Saúde".

## Fontes

- [Testes do Content Launcher e do Account Login](https://developer.amazon.com/docs/vega/2.0/content-launcher-testing)
- [Visão geral do Content Launcher](https://developer.amazon.com/docs/vega/2.0/content-launcher-overview)
- [Só para parceiros selecionados](https://community.amazondeveloper.com/t/getting-started-with-content-launcher/14104)
- [Navegação por voz na tela](https://developer.amazon.com/docs/vega/2.0/using-on-screen-nav)
