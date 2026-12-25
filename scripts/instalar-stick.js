/**
 * Instala o app no Fire Stick gravando o código da loja do Sky+ (`store id`), para o botão Sky do
 * controle abrir o Read on TV. Detalhes e porquê: docs/botao-sky.md.
 *
 * O código NÃO vai no pacote (a Amazon só o grava na instalação): por isso a instalação comum
 * (`vega device install-app`) não serve, e este script usa `vpm install-async --store-id`.
 *
 * Uso: node scripts/instalar-stick.js <IP[:porta]>
 *   ex.: node scripts/instalar-stick.js 192.168.1.2
 * Compile antes com `npm run build:release`. Precisa do `vega` no PATH (rode por `vega.sh exec`).
 */
const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const STORE_ID = 'B0CLKWMBJ4'; // Sky+ na loja; é o que o botão Sky do controle pede.
const COMPONENTE = 'com.readontv.vega.main';
const RAIZ = path.join(__dirname, '..');
// architecture do `device info` -> pasta do build.
const ARQS = {armv7l: 'armv7', aarch64: 'aarch64', x86_64: 'x86_64'};

function vega(args, opcoes = {}) {
  return execFileSync('vega', args, {encoding: 'utf8', ...opcoes});
}

function erro(msg) {
  console.error('ERRO: ' + msg);
  process.exit(1);
}

let alvo = process.argv[2];
if (!alvo) {
  erro('informe o aparelho. Uso: node scripts/instalar-stick.js <IP[:porta]>');
}
if (!alvo.includes(':')) {
  alvo += ':5555'; // porta padrão do modo desenvolvedor.
}

// Garante a conexão (um VVD aberto reinicia o vda e derruba o Stick).
try {
  vega(['exec', 'vda', 'connect', alvo], {stdio: ['ignore', 'ignore', 'ignore']});
} catch {
  // Já conectado, ou o connect falhou; o info abaixo confirma.
}

let arquitetura;
try {
  const info = JSON.parse(vega(['device', 'info', '-d', alvo]));
  arquitetura = ARQS[info.architecture];
  if (!arquitetura) {
    erro('arquitetura não reconhecida: ' + info.architecture);
  }
  console.log(`aparelho ${alvo} (${info.architecture} -> ${arquitetura})`);
} catch (e) {
  erro('não alcancei o aparelho em ' + alvo + '. Ligue-o e confira o IP. ' + e.message);
}

const vpkg = path.join(RAIZ, `build/${arquitetura}-release/readontv_${arquitetura}.vpkg`);
if (!fs.existsSync(vpkg)) {
  erro(`pacote não encontrado: ${vpkg}\n       Compile antes com: npm run build:release`);
}

const remoto = `/tmp/readontv_${arquitetura}.vpkg`;
console.log('enviando o pacote...');
vega(['exec', 'vda', '-s', alvo, 'push', vpkg, remoto], {stdio: ['ignore', 'ignore', 'inherit']});

// --store-id grava o código; --force atualiza por cima e mantém os dados do app.
console.log('instalando com o código da loja (' + STORE_ID + ')...');
const saida = vega([
  'exec', 'vda', '-s', alvo, 'shell',
  // O rm apaga o pacote enviado, mesmo se a instalação falhar.
  `vpm install-async ${remoto} --store-id=${STORE_ID} --force --timeout=15; rm -f ${remoto}`,
]);
if (!/success|INSTALLATION_COMPLETED/.test(saida)) {
  erro('a instalação não confirmou:\n' + saida);
}

console.log('abrindo o app...');
vega(['device', 'launch-app', '-a', COMPONENTE, '-d', alvo], {stdio: ['ignore', 'inherit', 'inherit']});
console.log('pronto. Aperte o botão Sky do controle para abrir o Read on TV.');
