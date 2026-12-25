# API Key do ADM (notificações)

Perfil de segurança "Read on TV", em Android/Kindle Settings no console da Amazon.
Vale só para o app assinado com o certificado de desenvolvimento abaixo; a versão da loja precisa de outra chave.

- **API Key Name:** Read on TV Stick dev
- **Package:** `com.readontv.vega`
- **MD5 Signature:** `E4:FB:53:C1:C5:7F:37:47:8C:BA:2D:CC:A7:14:38:77`
- **SHA256 Signature:** `EF:53:3C:A0:28:E7:1A:8E:A0:ED:AF:06:EF:B6:89:1E:8E:4C:2E:87:13:81:92:6B:29:5F:F0:48:BA:2E:0D:CB`

**API key:** fica no `.env` da raiz, fora do Git, porque o repositório é público. O `scripts/compilar.js` a põe no
`manifest.toml` só durante o build. Num clone novo, copie `.env.example` para `.env` e cole a chave, que está no console,
em Android/Kindle Settings > Show.

**Chave em uso desde 2026-12-25:** "Read on TV Sky dev", Package `br.com.skymais`, com as mesmas assinaturas. É temporária:
ver [id-do-pacote.md](id-do-pacote.md).

Como enviar um aviso e como o app o mostra: [notificacoes.md](notificacoes.md).

O Client Secret não fica aqui nem no app: só no console, em Web Settings.
