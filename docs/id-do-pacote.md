# Id do pacote: temporário, trocar antes de publicar

**Antes de publicar, o id tem de voltar para `com.readontv.vega`.** Desde 2026-12-25 o app usa `br.com.skymais`, o id do
app Sky+, que é de outra empresa: só serve para uso próprio, no aparelho de desenvolvimento.

## Por que está assim

O botão Sky do controle não abre um app: ele pede o endereço `amzns://apps?si=B0CLKWMBJ4`, o código do Sky+ na loja. O
Vega entrega esse pedido ao app instalado com esse código (`store id`); sem nenhum, abre a página do Sky+ na loja.

O `vega device install-app` não grava o código, e aí o "Abrir" da página só recarrega a própria loja. Instale assim, a
cada versão:

```bash
D=<IP>:5555
vega exec vda -s $D push build/armv7-release/readontv_armv7.vpkg /tmp/readontv_armv7.vpkg
vega exec vda -s $D shell "vpm install-async /tmp/readontv_armv7.vpkg --store-id=B0CLKWMBJ4 --force"
```

Para testar sem o controle (é o que o botão envia; validado no Stick em 2026-12-25, abriu o app direto):

```bash
vega exec vda -s $D shell "vmsgr send 'amzns://apps?si=B0CLKWMBJ4&launchPoint=partner_button'"
```

**Não testado:** o `store id` com o id original. Se bastar, o app pode voltar já para `com.readontv.vega`.

## O que muda enquanto estiver assim

- **A API key do ADM é outra**, "Read on TV Sky dev", no mesmo perfil de segurança "Read on TV" do console. Cada id tem a
  sua: com a do outro, o registro falha (`Failed to register with AmazonDeviceMessaging -1`). O ID de registro também muda.
- O app oficial da Sky não pode ficar instalado junto.

## Voltar ao id original

1. Na raiz do projeto:

   ```bash
   git grep -lz 'br\.com\.skymais' -- ':!docs/id-do-pacote.md' | xargs -0 sed -i 's/br\.com\.skymais/com.readontv.vega/g'
   ```

2. Confira que `git grep 'br\.com\.skymais'` só mostra este arquivo, apague-o e tire os avisos que apontam para ele em
   `CLAUDE.md` e `docs/notificacoes.md`.
3. No `.env`, volte a pôr em `ADM_API_KEY` a chave do id original, guardada em `ADM_API_KEY_READONTV` (ou copie do console).
   No console, apague a chave "Read on TV Sky dev".
4. Rode `npm test` e `npm run build:release`.
5. No Stick, desinstale a versão antiga (`vega device uninstall-app -a br.com.skymais.main -d <IP>:5555`) **antes** de
   instalar a nova: o Vega recusa dois apps com o mesmo deep link `readontv://` ("Package is invalid"). Os dados do app
   se perdem.
6. Abra o app e pegue o novo ID de registro do ADM ([notificacoes.md](notificacoes.md)). Para a loja, a API key é outra
   ([adm-api-key.md](adm-api-key.md)).
