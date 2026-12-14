## Chaves que um app comum lê (Fire Stick, Vega OS 2.1, 2026-12-14)

Lidas pela API nativa `IDeviceConfig.get` (componente `/com.amazon.kepler.device_config`), por um módulo C++ como o de `~/apps/system-preference/modules/device-config`. Foram testadas 357 chaves. Nas tabelas, a chave aparece sem o prefixo `com.amazon.devconf/system/`.

### Sem declarar nada (44)

| Chave | Valor neste Stick | O que é |
|---|---|---|
| `accessibility/CaptionsPrefBgColor` | `default` | Cor de fundo do texto da legenda |
| `accessibility/CaptionsPrefEdgeStyle` | `None` | Contorno das letras da legenda |
| `accessibility/CaptionsPrefFont` | `Default` | Fonte da legenda |
| `accessibility/CaptionsPrefTextBgOpacity` | `1` | Opacidade do fundo do texto da legenda |
| `accessibility/CaptionsPrefTextColor` | `default` | Cor do texto da legenda |
| `accessibility/CaptionsPrefTextColorOpacity` | `1` | Opacidade do texto da legenda |
| `accessibility/CaptionsPrefTextSize` | `normal` | Tamanho do texto da legenda |
| `accessibility/CaptionsPrefWindowBgColor` | `default` | Cor da janela da legenda |
| `accessibility/CaptionsPrefWindowBgColorOpacity` | `1` | Opacidade da janela da legenda |
| `accessibility/ClosedCaptioningEnabled` | `DISABLED` | Legendas ligadas |
| `accessibility/ColorCorrectionMode` | `off` | Correção de cor (daltonismo) |
| `accessibility/ColorInversionEnabled` | `DISABLED` | Inversão de cores |
| `accessibility/HighContrastTextEnabled` | `DISABLED` | Texto em alto contraste |
| `accessibility/PreferAudioDescription` | `DISABLED` | Preferir audiodescrição |
| `accessibility/ScreenMagnifierEnabled` | `DISABLED` | Lupa de tela |
| `accessibility/TextBannerEnabled` | `DISABLED` | Faixa de texto (Text Banner) |
| `accessibility/TimeToTakeAction` | `1` | Tempo para agir (mensagens que somem) |
| `accessibility/UiScaleFactor` | `1` | Escala da interface |
| `accessibility/VoiceViewEnabled` | `DISABLED` | Leitor de tela VoiceView |
| `configuration/hour-clock-system` | `24` | Relógio de 12 ou 24 horas |
| `configuration/locale` | `pt-BR` | Idioma e região |
| `configuration/time-zone` | `America/Sao_Paulo` | Fuso horário |
| `device-info/build-desc` | `OS 2.1 (TV Ship/535)` | Descrição do build do sistema |
| `device-info/build-fingerprint` | `4.0.415594.0(af87c227d5854e74)/535N:user/release-keys` | Identificador do build |
| `device-info/build-tags` | `release-keys` | Chaves de assinatura do build |
| `device-info/build-variant` | `user` | Variante do build (user, userdebug) |
| `device-info/hardware-name` | `mt8698d` | Chip do aparelho |
| `device-info/os-name` | `Kepler` | Nome do sistema |
| `device-info/os-version` | `2.1` | Versão do sistema |
| `device-info/product-manufacturer` | `Amazon` | Fabricante |
| `device-info/product-model` | `AFTCL001` | Modelo do aparelho |
| `device-info/profile` | `tv` | Tipo de aparelho |
| `device-info/software-version` | `2802010053520` | Versão do software |
| `device-info/user-agent` | `Kepler/2.1 (Linux; AFTCL001)` | User-Agent do sistema |
| `epl/enablement` | `Disable` | interno |
| `modes/deviceMode` | `0` | Modo do aparelho (interno) |
| `retail-experience/aqPqResetIntervalMs` | `1800000` | interno (modo loja; 30 min) |
| `retail-experience/brandLogoEnabled` | `false` | Logo da marca no modo loja |
| `retail-experience/brandLogoPosition` | `top` | Posição do logo no modo loja |
| `retail-experience/epopEnabled` | `false` | Material de ponto de venda no modo loja |
| `retail-experience/epopPosition` | `automatic` | Posição desse material |
| `settings/enterprisemode` | `DISABLE` | Modo empresarial |
| `sightwise-live/enablement` | `DISABLED` | interno |
| `timeservice/offset` | `-10800000` | Diferença para UTC em ms (-3 h) |

### Com privilégio (30)

| Chave | Valor neste Stick | O que é | Privilégio |
|---|---|---|---|
| `accessibility/AlexaCaptioningEnabled` | `DISABLED` | Legenda das respostas da Alexa | `accessibility` |
| `accessibility/AlxCapCapitalization` | `default` | Maiúsculas na legenda da Alexa | `accessibility` |
| `accessibility/AlxCapPrefEdgeStyle` | `none` | Contorno das letras da legenda da Alexa | `accessibility` |
| `accessibility/AlxCapPrefFont` | `default` | Fonte da legenda da Alexa | `accessibility` |
| `accessibility/AlxCapPrefTextColor` | `default` | Cor do texto da legenda da Alexa | `accessibility` |
| `accessibility/AlxCapPrefTextSize` | `normal` | Tamanho do texto da legenda da Alexa | `accessibility` |
| `accessibility/AlxCapPrefWindowBgColor` | `default` | Cor da janela da legenda da Alexa | `accessibility` |
| `accessibility/AlxPrefPrefBgColor` | `default` | Cor de fundo da legenda da Alexa | `accessibility` |
| `accessibility/CallCapPrefBgColor` | `default` | Cor de fundo da legenda de chamadas | `accessibility` |
| `accessibility/CallCapPrefFont` | `default` | Fonte da legenda de chamadas | `accessibility` |
| `accessibility/CallCapPrefTextColor` | `default` | Cor do texto da legenda de chamadas | `accessibility` |
| `accessibility/CallCapPrefTextSize` | `normal` | Tamanho do texto da legenda de chamadas | `accessibility` |
| `accessibility/CallCaptionsEnabled` | `0` | Legenda em chamadas | `accessibility` |
| `accessibility/CommsWithoutSpeechEnabled` | `0` | Comunicação sem fala | `accessibility` |
| `accessibility/RttEnabled` | `0` | Texto em tempo real (RTT) nas chamadas | `accessibility` |
| `accessibility/TapToAlexaEnabled` | `0` | Tocar para falar com a Alexa | `accessibility` |
| `accessibility/WebSettingsForPV` | `0` | interno (Prime Video) | `accessibility` |
| `idle/TimeoutToScreenOff` | `28800000` | Tempo ocioso até desligar a tela (8 h) | `idle.TimeoutToScreenOff` |
| `idle/TimeoutToScreensaver` | `900000` | Tempo ocioso até o protetor de tela (15 min) | `idle.TimeoutToScreensaver` |
| `idle/enableScreensaver` | `1` | Protetor de tela ligado | `idle.enableScreensaver` |
| `pcon/content-restriction-level` | `com.amazon.kepler.parental_controls/content_restriction_levels/br/12` | Classificação máxima do controle parental (BR, 12 anos) | `pcon` |
| `pcon/is-enabled` | `false` | Controle parental ligado | `pcon` |
| `pcon/pin-protect-app-launch-enabled` | (oculto) | PIN para abrir apps | `pcon` |
| `pcon/pin-protect-profile-switch-enabled` | (oculto) | PIN para trocar de perfil | `pcon` |
| `pcon/pin-protect-purchases-enabled` | (oculto) | PIN para compras | `pcon` |
| `probabilisticguardalloc/enabled` | `false` | interno (detector de erros de memória) | `probabilisticguardalloc.enabled` |
| `retail-demo/demo-type` | `none` | Tipo de demonstração de loja | `retail-demo` |
| `retail-demo/persist-demo-mode-enabled` | `false` | Manter o modo demonstração | `retail-demo` |
| `security/developer_mode` | `enable` | Modo de desenvolvedor | `security.developer_mode` |
| `security/secure-access` | `disabled` | interno | `security.secure-access` |

Nota: os privilégios vão no `[needs]` do `manifest.toml`, um por bloco:

```toml
[[needs.privilege]]
id = "com.amazon.devconf.privilege.<nome>"
```

As outras chaves `settings/*` (só `settings/enterprisemode` é livre), como reprodução automática, qualidade, som de navegação, e as `privacy-preferences/*` exigem assinatura da Amazon.
