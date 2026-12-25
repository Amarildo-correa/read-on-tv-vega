# Botão Sky do controle abrindo o Read on TV

Só para uso próprio, no Stick em modo desenvolvedor e sem o app da Sky instalado. Nada muda no código nem no id do app.

O botão não procura um app pelo nome: ele pede `amzns://apps?si=B0CLKWMBJ4`, o código do Sky+ na loja. O Vega entrega o
pedido ao app instalado com esse código (`store id`); sem nenhum, abre a página do Sky+ na loja.

O `vega device install-app` não grava o código. A cada versão, compile e instale com o script, que grava o código e
abre o app:

```bash
npm run build:release
npm run instalar:stick -- <IP>
```

À mão, o mesmo que o script faz:

```bash
D=<IP>:5555
vega exec vda -s $D push build/armv7-release/readontv_armv7.vpkg /tmp/readontv_armv7.vpkg
vega exec vda -s $D shell "vpm install-async /tmp/readontv_armv7.vpkg --store-id=B0CLKWMBJ4 --force"
```

Validado no Stick com o botão do controle em 2026-12-25. Para testar sem ele, envie o mesmo pedido:

```bash
vega exec vda -s $D shell "vmsgr send 'amzns://apps?si=B0CLKWMBJ4&launchPoint=partner_button'"
```

Para desfazer, desinstale o app e instale-o do jeito normal.
