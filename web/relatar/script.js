// Relatar um problema: decifra o código de diagnóstico da TV (src/domain/diagnostico.ts) e
// abre um issue novo no GitHub já preenchido. Sem servidor: tudo acontece aqui.

// Mesma ordem de FEEDS em src/domain/catalogo.ts (há teste): o bit i é o feed i.
const FEEDS = ['politica', 'economia', 'saude', 'educacao', 'justica', 'direitos-humanos', 'internacional', 'esportes', 'cultura', 'meio-ambiente', 'geral', 'ultimasnoticias'];

const NOMES = {
  politica: 'Política', economia: 'Economia', saude: 'Saúde', educacao: 'Educação',
  justica: 'Justiça', 'direitos-humanos': 'Direitos Humanos', internacional: 'Internacional',
  esportes: 'Esportes', cultura: 'Cultura', 'meio-ambiente': 'Meio Ambiente', geral: 'Geral',
  ultimasnoticias: 'Últimas notícias',
};

const NOVO_ISSUE = 'https://github.com/Amarildo-correa/read-on-tv-vega/issues/new';

/** `VVV-MMM` → {versao, falhas} (falhas null: a carga não tinha terminado), ou null se inválido. */
function decifrar(texto) {
  const achado = /^([0-9A-Z]{3})-?([0-9A-F]{3}|-{3})$/.exec(texto.trim().toUpperCase());
  if (!achado) return null;
  const versao = [...achado[1]].map((c) => parseInt(c, 36)).join('.');
  if (achado[2] === '---') return {versao, falhas: null};
  const mascara = parseInt(achado[2], 16);
  if (mascara >= 1 << FEEDS.length) return null;
  return {versao, falhas: FEEDS.filter((_, i) => mascara & (1 << i)).map((f) => NOMES[f])};
}

function descreverCarga(falhas) {
  if (!falhas) return 'Ainda não tinham carregado';
  if (falhas.length === 0) return 'Todas carregaram';
  if (falhas.length === FEEDS.length) return 'Nenhuma carregou';
  return `Não carregaram: ${falhas.join(', ')}`;
}

const campo = document.getElementById('codigo');
const quadro = document.getElementById('diagnostico');
const formulario = document.getElementById('relato');

function linha(rotulo, valor) {
  const div = document.createElement('div');
  const dt = document.createElement('dt');
  const dd = document.createElement('dd');
  dt.textContent = rotulo;
  dd.textContent = valor;
  div.append(dt, dd);
  return div;
}

function mostrar() {
  const texto = campo.value.trim();
  const lido = decifrar(texto);
  quadro.classList.toggle('invalido', !lido);
  if (lido) {
    quadro.replaceChildren(linha('Versão', lido.versao), linha('Editorias', descreverCarga(lido.falhas)));
  } else {
    quadro.replaceChildren(texto ? linha('Código não reconhecido', 'confira na TV') : linha('Sem código', 'opcional'));
  }
  return lido;
}

campo.value = new URLSearchParams(location.search).get('c') ?? '';
campo.addEventListener('input', mostrar);
mostrar();

formulario.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const lido = mostrar();
  const tipo = document.getElementById('tipo').value;
  const detalhes = document.getElementById('detalhes').value.trim();
  const corpo = [
    `**O que aconteceu:** ${tipo}`,
    '',
    detalhes,
    '',
    '---',
    lido
      ? `Código: \`${campo.value.trim().toUpperCase()}\` · versão ${lido.versao} · editorias: ${descreverCarga(lido.falhas)}`
      : 'Código: não informado',
  ].join('\n');
  const endereco = new URL(NOVO_ISSUE);
  endereco.searchParams.set('title', `${tipo}${lido ? ` (v${lido.versao})` : ''}`);
  endereco.searchParams.set('body', corpo);
  location.href = endereco.href;
});
