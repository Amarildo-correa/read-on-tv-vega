/**
 * Compila o app com a API key do ADM, que fica no `.env` (fora do Git). O Vega só a lê do
 * `manifest.toml`: ela entra nele durante o build e sai no fim, mesmo se o build falhar.
 * Uso: node scripts/compilar.js Release|Debug [opções do build-vega]
 */
const {spawn} = require('child_process');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const MANIFESTO = path.join(RAIZ, 'manifest.toml');
const ENV = path.join(RAIZ, '.env');
const INICIO = '# >>> api_key (scripts/compilar.js): não versionar';
const FIM = '# <<< api_key';

const [tipo = 'Release', ...opcoes] = process.argv.slice(2);

/** Tira a chave relendo o arquivo, para não desfazer uma edição feita durante o build. */
function semChave() {
  const texto = fs.readFileSync(MANIFESTO, 'utf8');
  const de = texto.indexOf(INICIO);
  const ate = texto.indexOf(FIM);
  if (de < 0 || ate < de) {
    return texto;
  }
  return texto.slice(0, de).trimEnd() + '\n' + texto.slice(ate + FIM.length).trimStart();
}

function limpar() {
  const limpo = semChave();
  if (limpo !== fs.readFileSync(MANIFESTO, 'utf8')) {
    fs.writeFileSync(MANIFESTO, limpo);
  }
}

if (fs.existsSync(ENV)) {
  process.loadEnvFile(ENV);
}
const chave = (process.env.ADM_API_KEY || '').trim();

limpar(); // Sobra de um build morto à força.
if (chave === '') {
  console.warn('AVISO: sem ADM_API_KEY no .env; o app compila, mas não recebe notificações.');
} else if (!/^[\w\-+/=]+(\.[\w\-+/=]+){2}$/.test(chave)) {
  console.error('ERRO: a ADM_API_KEY do .env não tem o formato de uma API key.');
  process.exit(1);
} else {
  const bloco = [INICIO, '[[extras]]', 'key = "api_key"', `value = "${chave}"`, FIM, ''];
  fs.appendFileSync(MANIFESTO, '\n' + bloco.join('\n'));
}

process.on('exit', limpar);
const build = spawn('react-native', ['build-vega', '--build-type', tipo, ...opcoes], {
  cwd: RAIZ,
  stdio: 'inherit',
});
// O build recebe o sinal e termina; a limpeza vem na saída dele.
['SIGINT', 'SIGTERM', 'SIGHUP'].forEach((s) => process.on(s, () => build.kill(s)));
build.on('error', (e) => {
  console.error('ERRO: ' + e.message);
  process.exit(1);
});
build.on('close', (codigo) => process.exit(codigo ?? 1));
