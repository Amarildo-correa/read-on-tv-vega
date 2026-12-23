/**
 * Gravação de voz (teste): ao segurar o botão da Alexa no controle, em qualquer tela, o app
 * grava o microfone até a soltura e envia o áudio ao PC de desenvolvimento, pela conexão local
 * (`vega device start-port-forwarding`). O PC devolve o texto, que fica no histórico da Busca; o
 * áudio não fica no aparelho nem vai para a internet.
 * O botão (KEY_SEARCH) não chega ao app; o sinal de que a Alexa+ abriu é o `blur`.
 */
import {useEffect, useRef} from 'react';
import {useKeplerAppStateManager} from '@amazon-devices/react-native-kepler';
// A regra pede o privilégio de mudar o volume para qualquer uso da biblioteca; gravar não o usa.
// eslint-disable-next-line @amazon-devices/kepler/api-privileges-check
import {
  AudioChannelMask,
  AudioRecordStreamBuilder,
  AudioSampleFormat,
  AudioSampleRate,
  AudioSource,
  AudioStatus,
} from '@amazon-devices/keplerscript-audio-lib';
import {
  PrivilegeState,
  SecurityManager,
} from '@amazon-devices/security-manager-lib';
import {emBase64, emWav} from '../domain/wav';
import {pedidoDaFala} from '../domain/pedido';
import {avisarDeFora} from './avisos';
import {pedir} from './pedidos';
import {TEXTO_SEM_SOM, TEXTO_SERVIDOR_FORA} from '../domain/historico';

/**
 * Liga a gravação de voz. Com `false`, o app não escuta a abertura da Alexa, não abre o
 * microfone, não pede a permissão e não fala com o PC: a Alexa fica com o microfone só para ela.
 */
const GRAVACAO_DE_VOZ: boolean = false;

const MICROFONE = 'com.amazon.audio.privilege.microphone.access';
const TAXA = 16000;
/** Um décimo de segundo de PCM mono de 16 bits. */
const BLOCO = 3200;
/** 1 s: a Alexa deixa o microfone em zero por uns 0,6 s logo no começo (medido no Stick). */
const MUDOS_PARA_ENCERRAR = 10;
/** Sem nenhum som nesse tempo, não é a Alexa+ ouvindo. */
const ESPERA_SOM_MS = 2000;
const LIMITE_MS = 30000;
/** Porta do PC encaminhada ao aparelho; recebe o WAV em base64. */
const PC = 'http://localhost:8099/voz';
/** Avisa o PC de uma gravação sem som nenhum, para ele registrar a falha no histórico. */
const PC_SEM_SOM = 'http://localhost:8099/sem-som';
const ESPERA_PERMISSAO_MS = 6000;

const log = (...partes: unknown[]) => console.log('[voz]', ...partes);

const mensagem = (erro: unknown) =>
  erro instanceof Error ? erro.message : JSON.stringify(erro);

/** Volume de 0 a 1 de um bloco de PCM 16 bits: médio (RMS) e pico. */
function medir(dados: ArrayBuffer) {
  const amostras = new Int16Array(dados, 0, Math.floor(dados.byteLength / 2));
  let soma = 0;
  let pico = 0;
  for (const a of amostras) {
    soma += a * a;
    pico = Math.max(pico, Math.abs(a));
  }
  const medio = Math.sqrt(soma / Math.max(1, amostras.length));
  return {medio: medio / 32768, pico: pico / 32768};
}

/** Pede o microfone ao usuário, se ainda não foi permitido. */
async function pedirMicrofone() {
  let estado = await SecurityManager.getPrivilegeState(MICROFONE);
  log('permissão ao abrir:', estado);
  if (estado !== PrivilegeState.ALLOW) {
    estado = await SecurityManager.requestPrivilege(MICROFONE);
  }
  log('permissão do microfone:', estado);
  return estado === PrivilegeState.ALLOW;
}

/**
 * Grava enquanto o botão do controle está apertado e devolve o PCM. O app não recebe a soltura:
 * quem a mostra é o microfone, que passa a entregar zero absoluto (o ambiente nunca é zero).
 */
async function gravar(): Promise<ArrayBuffer[]> {
  const construtor = new AudioRecordStreamBuilder();
  construtor.setAudioSource(AudioSource.VOICE_RECOGNITION);
  construtor.setAudioConfig({
    sampleRate: AudioSampleRate.SAMPLE_RATE_16_KHZ,
    channelMask: AudioChannelMask.CHANNEL_FRONT_LEFT,
    format: AudioSampleFormat.FORMAT_PCM_16_BIT,
  });
  const gravacao = await construtor.buildAsync();
  const blocos: ArrayBuffer[] = [];
  try {
    const estado = await gravacao.initCheckAsync();
    log('gravação iniciada:', AudioStatus[estado] ?? estado);
    const bloco = Math.max(
      BLOCO,
      await gravacao.getMinBufferSizeInBytesAsync(),
    );
    const inicio = Date.now();
    let mudos = 0;
    while (Date.now() - inicio < LIMITE_MS) {
      const dados = await gravacao.readAsync(bloco);
      if (medir(dados).pico > 0) {
        mudos = 0;
        blocos.push(dados);
      } else if (blocos.length > 0) {
        mudos++;
        if (mudos >= MUDOS_PARA_ENCERRAR) {
          break;
        }
      } else if (Date.now() - inicio > ESPERA_SOM_MS) {
        break;
      }
    }
  } finally {
    await AudioRecordStreamBuilder.destroyAsync(gravacao);
  }
  return blocos;
}

/** Manda o áudio ao PC, que transcreve e guarda o texto no histórico dele; falhas viram recado. */
async function enviar(blocos: ArrayBuffer[]) {
  if (blocos.length === 0) {
    log('nenhum som: gravação ruim');
    avisarDeFora(TEXTO_SEM_SOM);
    // Sem o servidor, a falha só vira recado.
    fetch(PC_SEM_SOM, {method: 'POST'}).catch(() => {});
    return;
  }
  const volumes = blocos.map((b) => medir(b));
  const wav = emWav(blocos, TAXA);
  log(
    `gravados ${((wav.length - 44) / (TAXA * 2)).toFixed(1)} s,`,
    `volume máximo ${Math.max(...volumes.map((v) => v.medio)).toFixed(4)},`,
    `pico ${Math.max(...volumes.map((v) => v.pico)).toFixed(4)}`,
  );
  let resposta: Awaited<ReturnType<typeof fetch>>;
  try {
    resposta = await fetch(PC, {
      method: 'POST',
      headers: {'Content-Type': 'text/plain'},
      body: emBase64(wav),
    });
  } catch (e) {
    log('servidor fora do ar:', mensagem(e));
    avisarDeFora(TEXTO_SERVIDOR_FORA);
    return;
  }
  if (!resposta.ok) {
    log('o PC recusou o áudio:', resposta.status);
    avisarDeFora(TEXTO_SERVIDOR_FORA);
    return;
  }
  const texto = await resposta.text();
  log('resposta do PC:', resposta.status, texto || '(vazio: gravação ruim)');
  // O servidor já pôs o texto no histórico dele: só aparece na Busca ao apertar Atualizar.
  const pedido = pedidoDaFala(texto);
  if (pedido) {
    pedir(pedido);
  }
}

function useGravacao() {
  const gravando = useRef(false);
  const permitido = useRef(false);
  const estadoDoApp = useKeplerAppStateManager();

  useEffect(() => {
    fetch(PC)
      .then((r) => log('conexão com o PC:', r.status))
      .catch((e) => log('sem conexão com o PC:', mensagem(e)));
  }, []);

  useEffect(() => {
    // Não já na abertura: o app, ao passar à frente, fecharia a janela do sistema, e a resposta
    // seria DENY.
    const espera = setTimeout(() => {
      pedirMicrofone()
        .then((sim) => {
          permitido.current = sim;
        })
        .catch((e) => log('erro na permissão:', mensagem(e)));
    }, ESPERA_PERMISSAO_MS);
    return () => clearTimeout(espera);
  }, []);

  useEffect(() => {
    // Ao abrir, a Alexa+ dispara `blur`, `focus` e `blur` em menos de 0,1 s. O `focus` não
    // encerra nada: o fim da gravação é a soltura do botão.
    const blur = estadoDoApp.addEventListener('blur', () => {
      // Sem permissão, a janela que cobre o app pode ser a do próprio pedido.
      if (!permitido.current || gravando.current) {
        return;
      }
      gravando.current = true;
      gravar()
        .then(enviar)
        .catch((e) => log('erro na gravação:', mensagem(e)))
        .finally(() => {
          gravando.current = false;
        });
    });
    return () => blur.remove();
  }, [estadoDoApp]);
}

/** Uma vez, na raiz do app: vale em todas as telas. */
export const useVoz: () => void = GRAVACAO_DE_VOZ ? useGravacao : () => {};
