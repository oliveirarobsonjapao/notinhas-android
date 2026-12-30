const K = 'notinhas-v1', RK = 'notinhas-rascunho', MK = 'notinhas-mes';
const $ = id => document.getElementById(id);
const MESES = ['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const pad = n => String(n).padStart(2, '0');
const hoje = () => { const t = new Date(); return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dataCurta = d => `${d.slice(8)}/${d.slice(5, 7)}`;
const arred = v => Math.round(v * 100) / 100;

let st = { notas: [], moeda: 'JPY' };
try { const s = JSON.parse(localStorage.getItem(K)); if (s && Array.isArray(s.notas)) st = s; } catch (e) {}
let mes = null;
try { mes = localStorage.getItem(MK); } catch (e) {}
if (!/^\d{4}-\d{2}$/.test(mes || '')) mes = hoje().slice(0, 7);
let editId = null, rawTxt = '', worker = null;

function gravar() {
  try { localStorage.setItem(K, JSON.stringify(st)); return true; }
  catch (e) { msg('Não foi possível salvar neste navegador.'); return false; }
}
function msg(t) { $('msg').textContent = t; }
function lembrarMes() { try { localStorage.setItem(MK, mes); } catch (e) {} }
const yen = n => new Intl.NumberFormat(st.moeda === 'BRL' ? 'pt-BR' : 'ja-JP', { style: 'currency', currency: st.moeda }).format(n);
const doMes = m => st.notas.filter(n => n.date.slice(0, 7) === m).sort((a, b) => a.date.localeCompare(b.date) || a.id - b.id);
const somaMes = m => arred(doMes(m).reduce((s, n) => s + n.total, 0));

// ---- telas ----
function inicio() {
  const t = somaMes(mes), a = mes.slice(0, 4);
  $('lmes').textContent = `${MESES[+mes.slice(5) - 1]} ${a}`;
  $('ttl').textContent = yen(t);
  $('qtd').textContent = doMes(mes).length;
  $('soma').textContent = yen(t);
  $('hist').innerHTML = Array.from({ length: 12 }, (_, i) => {
    const m = `${a}-${pad(i + 1)}`, c = doMes(m).length;
    return `<div class="row mes" data-m="${m}"><span>${MESES[i]}</span><span>${c ? `${c} · <b>${yen(somaMes(m))}</b>` : '<small>—</small>'}</span></div>`;
  }).join('');
}
function notas() {
  const l = doMes(mes);
  $('ltit').textContent = `${MESES[+mes.slice(5) - 1]} ${mes.slice(0, 4)} 明細`;
  $('lista').innerHTML = l.length
    ? l.map(n => `<div class="row"><span><b>${dataCurta(n.date)}</b> ${esc(n.loja || 'Sem loja')}</span><span><b>${yen(n.total)}</b><button class="sec" data-e="${n.id}">Editar</button><button class="sec del" data-d="${n.id}">✕</button></span></div>`).join('')
    : '<small>Nenhuma notinha neste mês.</small>';
  $('tmes').textContent = `Total do mês: ${yen(somaMes(mes))}`;
}
function atualizar() { inicio(); notas(); }
function mostrar(i) {
  [0, 1, 2].forEach(j => { $('tab' + j).hidden = i !== j; });
  document.querySelectorAll('nav button').forEach(b => {
    if (+b.dataset.t === i) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  });
  atualizar();
  scrollTo(0, 0);
}

// ---- revisão (foto ou lançamento manual) ----
function abrirRev(d, raw, aviso) {
  editId = d.id ?? null;
  rawTxt = raw || '';
  $('f-data').value = d.date || hoje();
  $('f-total').value = d.total ?? '';
  $('f-loja').value = d.loja || '';
  $('raw').textContent = rawTxt || '(lançamento manual)';
  $('rev').hidden = false;
  $('status').textContent = aviso || '';
  salvarRascunho();
}
function fecharRev() {
  $('rev').hidden = true; editId = null; rawTxt = '';
  try { localStorage.removeItem(RK); } catch (e) {}
}
// salvamento automático do que está sendo digitado (sobrevive a recarregar a página)
function salvarRascunho() {
  if ($('rev').hidden) return;
  try {
    localStorage.setItem(RK, JSON.stringify({
      id: editId, date: $('f-data').value, total: $('f-total').value, loja: $('f-loja').value, raw: rawTxt
    }));
  } catch (e) {}
}

// ---- leitura da foto (OCR) ----
async function paraCanvas(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('não consegui abrir a imagem'));
      i.src = url;
    });
    const k = Math.min(1, 2400 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    const ctx = c.getContext('2d');
    ctx.filter = 'grayscale(1) contrast(1.3)';
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
async function lerFoto(file) {
  if (!file) return;
  mostrar(1);
  try {
    $('status').textContent = 'Preparando imagem…';
    const canvas = await paraCanvas(file);
    if (typeof Tesseract === 'undefined') throw new Error('o leitor de texto não carregou (verifique a internet)');
    if (!worker) worker = await Tesseract.createWorker(['jpn', 'eng'], 1, {
      logger: m => { if (m.status === 'recognizing text') $('status').textContent = `Lendo a notinha… ${Math.round(m.progress * 100)}%`; }
    });
    $('status').textContent = 'Lendo a notinha…';
    const { data } = await worker.recognize(canvas);
    const text = (data && data.text) || '';
    const r = Parser.parse(text);
    abrirRev({ date: r.date, total: r.total }, text, r.total == null ? 'Não achei o total. Digite abaixo.' : 'Confira os dados e salve.');
  } catch (e) {
    $('status').textContent = 'Erro ao ler: ' + e.message + '. Você pode lançar sem foto.';
  }
}

// ---- eventos ----
document.querySelectorAll('nav button').forEach(b => b.onclick = () => mostrar(+b.dataset.t));
$('bcam').onclick = () => $('camera').click();
$('bgal').onclick = () => $('gallery').click();
$('camera').onchange = e => { lerFoto(e.target.files[0]); e.target.value = ''; };
$('gallery').onchange = e => { lerFoto(e.target.files[0]); e.target.value = ''; };
$('manual').onclick = () => abrirRev({}, '', 'Preencha os dados.');
$('rev').addEventListener('input', salvarRascunho);
$('cancelar').onclick = () => { fecharRev(); $('status').textContent = ''; };
$('salvar').onclick = () => {
  const date = $('f-data').value, total = parseFloat($('f-total').value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(total) || total < 0) { $('status').textContent = 'Preencha data e total.'; return; }
  const n = { id: editId ?? Date.now(), date, total: arred(total), loja: $('f-loja').value.trim() };
  const i = editId == null ? -1 : st.notas.findIndex(x => x.id === editId);
  if (i >= 0) st.notas[i] = n; else st.notas.push(n);
  if (!gravar()) return;
  fecharRev();
  mes = date.slice(0, 7); lembrarMes(); $('mes').value = mes;
  mostrar(2);
  msg('Notinha salva ✔');
};
$('lista').onclick = e => {
  const ed = e.target.dataset.e, dl = e.target.dataset.d;
  if (ed) {
    const n = st.notas.find(x => String(x.id) === ed);
    if (n) { abrirRev(n, '', `Editando notinha de ${dataCurta(n.date)}.`); mostrar(1); }
  }
  if (dl && confirm('Apagar esta notinha?')) {
    st.notas = st.notas.filter(x => String(x.id) !== dl);
    gravar(); atualizar(); msg('Notinha apagada.');
  }
};
$('hist').onclick = e => {
  const r = e.target.closest('[data-m]');
  if (!r) return;
  mes = r.dataset.m; $('mes').value = mes; lembrarMes(); mostrar(2);
};
$('mes').onchange = () => { if (!$('mes').value) return; mes = $('mes').value; lembrarMes(); atualizar(); };
$('moeda').onchange = () => { st.moeda = $('moeda').value; gravar(); atualizar(); };

$('exp').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'notinhas', versao: 1, moeda: st.moeda, notas: st.notas }, null, 2)], { type: 'application/json' }));
  a.download = `notinhas-backup-${hoje()}.json`;
  a.click();
};
$('imp').onclick = () => $('arq').click();
$('arq').onchange = async e => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  try {
    const n = JSON.parse(await f.text());
    if (!n || !Array.isArray(n.notas) || !n.notas.every(x => x && /^\d{4}-\d{2}-\d{2}$/.test(x.date) && typeof x.total === 'number')) throw new Error('formato');
    const ids = new Set(st.notas.map(x => String(x.id)));
    let novas = 0;
    for (const x of n.notas) if (!ids.has(String(x.id))) { st.notas.push(x); ids.add(String(x.id)); novas++; }
    gravar(); atualizar();
    msg(`${novas} notinha(s) restaurada(s).`);
  } catch (x) { msg('Arquivo de backup inválido.'); }
};

// ---- início ----
$('mes').value = mes;
$('moeda').value = st.moeda;
let rascunho = null;
try { rascunho = JSON.parse(localStorage.getItem(RK)); } catch (e) {}
if (rascunho) { abrirRev(rascunho, rascunho.raw, 'Rascunho restaurado.'); mostrar(1); }
else mostrar(0);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
