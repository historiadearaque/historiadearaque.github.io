// O vídeo só carrega do YouTube quando a pessoa pede.
const tela = document.querySelector('.tela[data-yt]');
function tocar(seg) {
  const f = document.createElement('iframe');
  f.src = `https://www.youtube-nocookie.com/embed/${tela.dataset.yt}?autoplay=1&rel=0&start=${seg}`;
  f.title = 'Vídeo: ' + document.querySelector('h1').textContent;
  f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  f.allowFullscreen = true;
  f.referrerPolicy = 'strict-origin-when-cross-origin';
  tela.replaceChildren(f);
  f.focus({ preventScroll: true });
}

// Cookies: o site não grava nenhum; só o vídeo do YouTube pode. Sem permissão, nada dele carrega.
document.documentElement.classList.add('js');
let pendente = null;
const lerEscolha = () => { try { return localStorage.getItem('video-no-site'); } catch { return null; } };
function avisar() {
  document.querySelector('.cookies')?.remove();
  const d = document.createElement('section');
  d.className = 'cookies';
  d.setAttribute('aria-label', 'Escolha de cookies');
  d.innerHTML = `<div class="faixa"><p><strong>O nosso site não usa cookies. O vídeo do YouTube pode usar.</strong> Tu deixa o vídeo abrir aqui dentro? <a href="/privacidade/">Privacidade e cookies</a></p>
<div><button type="button" value="sim">Permitir o vídeo</button><button type="button" value="nao">Não permitir</button></div></div>`;
  d.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    try { localStorage.setItem('video-no-site', b.value); } catch { /* navegador sem memória: pergunta de novo */ }
    d.remove();
    const seg = pendente;
    pendente = null;
    if (b.value === 'sim' && seg !== null) { tocar(seg); tela.scrollIntoView({ block: 'center' }); }
    if (b.value === 'nao' && tela?.querySelector('iframe')) location.reload();
  }));
  document.body.append(d);
  return d;
}
if (!lerEscolha()) avisar();
document.querySelectorAll('.escolher').forEach(b => { b.hidden = false; b.addEventListener('click', () => { pendente = null; avisar().querySelector('button').focus(); }); });
if (tela) document.querySelectorAll('[data-seg]').forEach(a => a.addEventListener('click', ev => {
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  const escolha = lerEscolha();
  if (escolha === 'nao') return; // o link abre no YouTube
  ev.preventDefault();
  if (escolha !== 'sim') { pendente = a.dataset.seg; avisar().querySelector('button').focus(); return; }
  tocar(a.dataset.seg);
  tela.scrollIntoView({ block: 'center' });
}));

// O número da fonte abre a fonte ali mesmo, embaixo do parágrafo.
document.querySelectorAll('.cit').forEach(c => {
  c.setAttribute('aria-expanded', 'false');
  c.addEventListener('click', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    const aberta = c.getAttribute('aria-expanded') === 'true';
    document.querySelectorAll('.nota-fonte').forEach(n => n.remove());
    document.querySelectorAll('.cit[aria-expanded=true]').forEach(x => x.setAttribute('aria-expanded', 'false'));
    if (aberta) return;
    const n = document.createElement('div');
    n.className = 'nota-fonte';
    n.setAttribute('role', 'note');
    n.innerHTML = document.querySelector(c.getAttribute('href')).innerHTML;
    c.closest('p').after(n);
    c.setAttribute('aria-expanded', 'true');
  });
});

// Índice: marca onde a pessoa está; no celular começa fechado.
const indice = document.querySelector('.indice details');
if (indice) {
  const estreito = matchMedia('(max-width:62rem)');
  const ajustar = () => { indice.open = !estreito.matches; };
  ajustar();
  estreito.addEventListener('change', ajustar);
  const itens = [...indice.querySelectorAll('a')];
  itens.forEach(a => a.addEventListener('click', () => { if (estreito.matches) indice.open = false; }));
  const partes = itens.map(a => document.querySelector(a.getAttribute('href')));
  let pedido = false;
  const marcar = () => {
    pedido = false;
    let atual = -1;
    partes.forEach((p, i) => { if (p.getBoundingClientRect().top < innerHeight * .35) atual = i; });
    if (atual < 0) indice.scrollTop = 0;
    itens.forEach((a, i) => {
      if (i !== atual) return a.removeAttribute('aria-current');
      if (a.hasAttribute('aria-current')) return;
      a.setAttribute('aria-current', 'true');
      if (!estreito.matches) indice.scrollTop = a.offsetTop - indice.clientHeight / 2;
    });
  };
  addEventListener('scroll', () => { if (!pedido) { pedido = true; requestAnimationFrame(marcar); } }, { passive: true });
  marcar();
}

const comp = document.querySelector('.compartilhar');
if (comp) comp.addEventListener('click', async () => {
  const url = document.querySelector('link[rel=canonical]').href;
  if (navigator.share) { try { await navigator.share({ title: comp.dataset.titulo, url }); } catch { /* a pessoa desistiu */ } return; }
  try { await navigator.clipboard.writeText(url); comp.textContent = 'Link copiado'; } catch { comp.textContent = url; }
  setTimeout(() => { comp.textContent = 'Compartilhar esta história'; }, 2500);
});

// Arquivo da página inicial: carimbo e busca. Sem script, a lista inteira aparece.
const arquivo = document.querySelector('.arquivo .fichas');
if (arquivo) {
  const limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const fichas = [...arquivo.children].map(li => ({ li, texto: limpo(li.textContent) }));
  const botoes = [...document.querySelectorAll('.filtro')];
  const busca = document.querySelector('#busca');
  let selo = '';
  const filtrar = () => {
    const palavras = limpo(busca.value).split(/\s+/).filter(Boolean);
    let n = 0;
    fichas.forEach(({ li, texto }) => {
      li.hidden = (selo && li.dataset.selo !== selo) || !palavras.every(p => texto.includes(p));
      if (!li.hidden) n++;
    });
    botoes.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.selo === selo)));
    document.querySelector('.arquivo .conta').textContent = n === 1 ? '1 história' : `${n} histórias`;
    document.querySelector('.arquivo .vazio').hidden = n > 0;
  };
  botoes.forEach(b => b.addEventListener('click', () => { selo = selo === b.dataset.selo ? '' : b.dataset.selo; filtrar(); }));
  busca.addEventListener('input', filtrar);
  document.querySelector('.limpar').addEventListener('click', () => { selo = ''; busca.value = ''; filtrar(); busca.focus(); });
  filtrar();
}

// Imposto: começa em zero e soma o ritmo por segundo. O ritmo é o oficial, copiado pelo robô; sem ele, a nossa estimativa.
const painel = document.querySelector('.painel');
if (painel) {
  const inicio = performance.timeOrigin;
  const reais = n => 'R$ ' + Math.floor(n).toLocaleString('pt-BR');
  const ano = document.querySelector('.imposto .ano');
  let porSegundo = Number(painel.dataset.porSegundo);
  let oficial = null;
  const contar = () => {
    const agora = Date.now();
    painel.textContent = reais((agora - inicio) / 1000 * porSegundo);
    if (oficial) ano.textContent = `No ano, já são ${reais(oficial.total + (agora - oficial.zero) / 1000 * porSegundo)}.`;
  };
  document.querySelector('.legenda-painel').textContent = 'É quanto o Brasil pagou de imposto, em média, desde que tu abriu esta página.';
  contar();
  setInterval(contar, matchMedia('(prefers-reduced-motion:reduce)').matches ? 1000 : 100);
  fetch(painel.dataset.oficial, { signal: AbortSignal.timeout(6000) }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(d => {
    const zero = Date.parse(d.dia + 'T00:00:00-03:00');
    const idade = Date.now() - zero;
    const anoAtual = new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' }).slice(0, 4);
    // Cópia de outro ano, com mais de 3 dias ou com número estranho não serve: fica a estimativa.
    if (d.dia.slice(0, 4) !== anoAtual || !(idade >= 0 && idade < 3 * 864e5) || !(d.total >= 0) || !(d.porSegundo > 2e4 && d.porSegundo < 1e6)) return;
    porSegundo = d.porSegundo;
    oficial = { total: d.total, zero };
    const [, mes, dia] = d.lido.slice(0, 10).split('-');
    document.querySelector('.imposto .conta').textContent = `Total e ritmo do Impostômetro da ACSP, lidos em ${dia}/${mes} às ${d.lido.slice(11).replace(':', 'h')}, somando União, estados e municípios.`;
    ano.hidden = false;
    contar();
  }).catch(() => {});
}
