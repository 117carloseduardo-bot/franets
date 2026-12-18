// Laboratório de risco: calculadora de posição, drawdown visual, expectativa/sequências e Monte Carlo.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;

TP.CONTRACTS = [
  { k: 'MES', n: 'Micro S&P 500', pv: 5, tick: 0.25, cur: 'US$' },
  { k: 'ES', n: 'E-mini S&P 500', pv: 50, tick: 0.25, cur: 'US$' },
  { k: 'MNQ', n: 'Micro Nasdaq', pv: 2, tick: 0.25, cur: 'US$' },
  { k: 'NQ', n: 'E-mini Nasdaq', pv: 20, tick: 0.25, cur: 'US$' },
  { k: 'MYM', n: 'Micro Dow', pv: 0.5, tick: 1, cur: 'US$' },
  { k: 'YM', n: 'E-mini Dow', pv: 5, tick: 1, cur: 'US$' },
  { k: 'MCL', n: 'Micro petróleo', pv: 100, tick: 0.01, cur: 'US$' },
  { k: 'CL', n: 'Petróleo WTI', pv: 1000, tick: 0.01, cur: 'US$' },
  { k: 'MGC', n: 'Micro ouro', pv: 10, tick: 0.1, cur: 'US$' },
  { k: 'GC', n: 'Ouro', pv: 100, tick: 0.1, cur: 'US$' },
  { k: 'WIN', n: 'Mini índice B3', pv: 0.2, tick: 5, cur: 'R$' },
  { k: 'WDO', n: 'Mini dólar B3', pv: 10, tick: 0.5, cur: 'R$' }
];

// Desenho em canvas com nitidez em telas retina e redesenho ao redimensionar.
// Resolve variáveis CSS (inclusive light-dark()) para uma cor que o canvas entende.
TP.css = v => {
  let pr = TP._probe; if (!pr) { pr = TP._probe = document.createElement('span'); pr.style.display = 'none'; document.body.appendChild(pr); }
  pr.style.color = 'var(' + v + ')'; return getComputedStyle(pr).color;
};
TP.canvas = (cv, draw) => {
  const paint = () => {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    const d = devicePixelRatio || 1; cv.width = w * d; cv.height = h * d;
    const c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, h);
    c.font = '12px ' + TP.css('--b'); draw(c, w, h);
  };
  const ro = new ResizeObserver(paint); ro.observe(cv);
  return paint;
};
// Probabilidade de ao menos uma sequência de k perdas em n trades (perda com prob. q).
TP.pRun = (n, k, q) => {
  let dp = new Array(k).fill(0); dp[0] = 1; let hit = 0;
  for (let t = 0; t < n; t++) {
    const nw = new Array(k).fill(0);
    for (let r = 0; r < k; r++) { const p = dp[r]; if (!p) continue; nw[0] += p * (1 - q); if (r + 1 >= k) hit += p * q; else nw[r + 1] += p * q; }
    dp = nw;
  }
  return hit;
};

const field = (id, lab, val, extra = '') => `<div><label for="${id}">${lab}</label><input id="${id}" value="${esc(val)}" inputmode="decimal" ${extra}></div>`;
const num = (el, id) => TP.parseNum($('#' + id, el).value);

TP.views.laboratorio = { title: 'Laboratório', render(el) {
  let tab = TP.store.get('labtab', 'pos');
  const tabs = [['pos', 'Tamanho da posição'], ['dd', 'Drawdown visual'], ['exp', 'Expectativa e sequências'], ['mc', 'Monte Carlo']];
  el.innerHTML = `<h1 style="margin-top:28px">Laboratório de risco</h1>
    <p class="mute">Ferramentas para sentir na pele a matemática das aulas 1.4, 1.10, 2.7, 3.4 e 3.5. Mude os números e veja o efeito.</p>
    <div class="tabs" role="group" aria-label="Ferramenta">${tabs.map(([k, t]) => `<button aria-pressed="${k === tab}" data-t="${k}">${t}</button>`).join('')}</div><div id="lab"></div>`;
  const box = $('#lab', el);
  const show = () => { $$('[data-t]', el).forEach(b => b.setAttribute('aria-pressed', b.dataset.t === tab)); box.innerHTML = ''; ({ pos, dd, exp, mc })[tab](box); };
  $$('[data-t]', el).forEach(b => b.onclick = () => { tab = b.dataset.t; TP.store.set('labtab', tab); show(); });
  show();
} };

// ---------- calculadora de posição ----------
function pos(el) {
  const s = TP.store.get('lab-pos', { c: 'MES', mode: 'usd', risk: 200, ddv: 2000, pct: 10, e: '5000', st: '4994', tg: '5012' });
  el.innerHTML = `<div class="grid g2">
    <div class="card"><div class="formgrid">
      <div><label for="pc">Contrato</label><select id="pc">${TP.CONTRACTS.map(c => `<option value="${c.k}"${c.k === s.c ? ' selected' : ''}>${c.k} · ${c.n}</option>`).join('')}</select></div>
      <div><label for="pm">Definir risco por</label><select id="pm"><option value="usd"${s.mode === 'usd' ? ' selected' : ''}>Valor fixo</option><option value="pct"${s.mode === 'pct' ? ' selected' : ''}>% do drawdown</option></select></div>
      ${field('pr', 'Risco máximo por trade', s.risk)}
      ${field('pd', 'Drawdown da conta', s.ddv)}
      ${field('pp', '% do drawdown por trade', s.pct)}
      ${field('pe', 'Preço de entrada', s.e)}
      ${field('ps', 'Preço do stop', s.st)}
      ${field('pt', 'Preço do alvo (opcional)', s.tg)}
    </div></div>
    <div id="pout"></div></div>`;
  const calc = () => {
    const c = TP.CONTRACTS.find(x => x.k === $('#pc', el).value), mode = $('#pm', el).value;
    const ddv = num(el, 'pd'), pct = num(el, 'pp');
    const risk = mode === 'pct' ? ddv * pct / 100 : num(el, 'pr');
    $('#pr', el).disabled = mode === 'pct'; $('#pp', el).disabled = mode !== 'pct';
    const e = num(el, 'pe'), st = num(el, 'ps'), tg = num(el, 'pt');
    TP.store.set('lab-pos', { c: c.k, mode, risk: $('#pr', el).value, ddv: $('#pd', el).value, pct: $('#pp', el).value, e: $('#pe', el).value, st: $('#ps', el).value, tg: $('#pt', el).value });
    const out = $('#pout', el);
    if ([risk, e, st].some(isNaN) || e === st) { out.innerHTML = '<div class="card">Preencha risco, entrada e stop (diferentes).</div>'; return; }
    const long = st < e, dist = Math.abs(e - st), ticks = Math.round(dist / c.tick), per = dist * c.pv, n = Math.floor(risk / per + 1e-9);
    const tot = n * per, gain = !isNaN(tg) ? (long ? tg - e : e - tg) * c.pv * n : NaN, rr = !isNaN(tg) ? (long ? tg - e : e - tg) / dist : NaN;
    const lives = ddv > 0 && tot > 0 ? ddv / tot : NaN;
    const micro = TP.CONTRACTS.find(x => x.k === 'M' + c.k), full = TP.CONTRACTS.find(x => 'M' + x.k === c.k);
    const alt = micro ? `Com o micro ${micro.k} você poderia operar ${Math.floor(risk / (dist * micro.pv) + 1e-9)} contratos e chegar mais perto do risco planejado.` : full ? `Para comparar: 1 ${full.k} arriscaria ${c.cur} ${TP.fmt(dist * full.pv)} neste stop.` : '';
    const warn = !isNaN(rr) && rr < 0 ? 'O alvo está do lado errado da entrada.' : (long ? 'Compra' : 'Venda') + ': stop ' + (long ? 'abaixo' : 'acima') + ' da entrada.';
    out.innerHTML = `<div class="card">
      <p class="mute small" style="margin:0">${esc(warn)}</p>
      <div class="kpi acc" style="font-size:72px">${n}</div><p style="margin:0 0 12px;font-weight:600">${n === 1 ? 'contrato' : 'contratos'} de ${c.k}${n === 0 ? ' — não cabe nenhum contrato com esse risco' : ''}</p>
      <div class="grid g4">
        <div><span class="mute small">Stop</span><div class="kpi" style="font-size:26px">${TP.fmt(dist, String(c.tick).split('.')[1]?.length || 0)} pts</div><span class="small mute">${ticks} ticks</span></div>
        <div><span class="mute small">Risco por contrato</span><div class="kpi" style="font-size:26px">${c.cur} ${TP.fmt(per)}</div></div>
        <div><span class="mute small">Risco total</span><div class="kpi" style="font-size:26px">${c.cur} ${TP.fmt(tot)}</div><span class="small mute">limite ${c.cur} ${TP.fmt(risk)}</span></div>
        ${!isNaN(gain) ? `<div><span class="mute small">Ganho no alvo</span><div class="kpi" style="font-size:26px">${c.cur} ${TP.fmt(gain)}</div><span class="small mute">R:R ${TP.fmt(rr)}</span></div>` : ''}
        ${!isNaN(lives) ? `<div><span class="mute small">Vidas no drawdown</span><div class="kpi" style="font-size:26px">${TP.fmt(lives, 1)}</div><span class="small mute">${lives < 8 ? 'abaixo de 8: arriscado' : lives < 10 ? 'aceitável' : 'confortável'}</span></div>` : ''}
      </div>
      ${alt ? `<p class="small" style="margin-bottom:0">${esc(alt)}</p>` : ''}
    </div>`;
  };
  $$('input,select', el).forEach(i => i.addEventListener('input', calc)); calc();
}

// ---------- drawdown visual ----------
const DD_PRESETS = {
  'Lucro que voltou': '50000,50900,50300\n50300,51400,50600\n50600,50700,49400\n49400,49800,49100\n49100,49300,48600',
  'Subida constante': '49900,50600,50500\n50400,51200,51100\n51000,52000,51900\n51700,52600,52400\n52300,52500,51800',
  'Começo ruim': '49600,50100,49700\n49000,49800,49200\n48700,49600,49500\n49400,50500,50400\n50300,51300,51200'
};
function dd(el) {
  const s = TP.store.get('lab-dd', { start: 50000, dd: 2000, lock: true, txt: DD_PRESETS['Lucro que voltou'] });
  el.innerHTML = `<div class="grid g2">
    <div class="card">
      <div class="formgrid">${field('ds', 'Saldo inicial', s.start)}${field('dv', 'Drawdown máximo', s.dd)}</div>
      <label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:12px 0"><input type="checkbox" id="dl" style="width:auto;min-height:0" ${s.lock ? 'checked' : ''}> O trailing trava no saldo inicial</label>
      <label for="dt">Um dia por linha: menor saldo, maior saldo, saldo de fechamento</label>
      <textarea id="dt" rows="7">${esc(s.txt)}</textarea>
      <div class="row" style="margin-top:8px">${Object.keys(DD_PRESETS).map(k => `<button class="btn ghost sm" data-p="${esc(k)}">${esc(k)}</button>`).join('')}</div>
      <p class="small mute">No trailing intradiário consideramos o pior caso: a máxima do dia aconteceu antes da mínima.</p>
    </div>
    <div><div class="chartbox" style="height:340px"><canvas id="dc" style="height:100%" aria-label="Saldo diário e pisos de cada tipo de drawdown"></canvas></div><div id="dres"></div></div>
  </div>`;
  let data = null;
  const paint = TP.canvas($('#dc', el), (c, w, h) => {
    if (!data) return;
    const { days, start, ddv, floors } = data;
    const all = days.flatMap(d => [d.lo, d.hi]).concat(floors.flatMap(f => f.v), [start - ddv]);
    const lo = Math.min(...all) - ddv * .08, hi = Math.max(...all) + ddv * .08;
    const L = 8, R = 72, T = 14, B = 26, X = i => L + (w - L - R) * (i + .5) / days.length, Y = v => T + (h - T - B) * (hi - v) / (hi - lo);
    const ink = TP.css('--ink'), mute = TP.css('--mute'), line = TP.css('--line');
    c.strokeStyle = line; c.fillStyle = mute; c.textAlign = 'left';
    for (let k = 0; k <= 4; k++) { const v = lo + (hi - lo) * k / 4, y = Y(v); c.beginPath(); c.moveTo(L, y); c.lineTo(w - R, y); c.stroke(); c.fillText(TP.fmt0(v), w - R + 6, y + 4); }
    c.textAlign = 'center'; days.forEach((d, i) => c.fillText('Dia ' + (i + 1), X(i), h - 8));
    const cols = { 'Estático': mute, 'EOD': TP.css('--ok'), 'Intradiário': '#ff4a1c' };
    floors.forEach(f => {
      c.strokeStyle = cols[f.n]; c.lineWidth = 2.5; c.setLineDash(f.n === 'Estático' ? [6, 5] : []); c.beginPath();
      f.v.forEach((v, i) => { const x0 = X(i) - (w - L - R) / days.length / 2, x1 = x0 + (w - L - R) / days.length; if (!i) c.moveTo(x0, Y(v)); else c.lineTo(x0, Y(v)); c.lineTo(x1, Y(v)); });
      c.stroke(); c.setLineDash([]);
      c.fillStyle = cols[f.n]; c.textAlign = 'right'; c.fillText(f.n, w - R - 4, Y(f.v[f.v.length - 1]) - 6);
    });
    days.forEach((d, i) => { c.strokeStyle = ink; c.lineWidth = 3; c.beginPath(); c.moveTo(X(i), Y(d.lo)); c.lineTo(X(i), Y(d.hi)); c.stroke(); c.fillStyle = ink; c.fillRect(X(i) - 9, Y(d.cl) - 1.5, 18, 3); });
  });
  const calc = () => {
    const start = num(el, 'ds'), ddv = num(el, 'dv'), lock = $('#dl', el).checked, txt = $('#dt', el).value;
    TP.store.set('lab-dd', { start: $('#ds', el).value, dd: $('#dv', el).value, lock, txt });
    const days = txt.split('\n').map(l => l.split(/[;,\t]\s*|\s+/).map(TP.parseNum)).filter(a => a.length >= 3 && a.slice(0, 3).every(x => !isNaN(x))).map(a => ({ lo: Math.min(a[0], a[2]), hi: Math.max(a[1], a[2]), cl: a[2] }));
    if (!days.length || isNaN(start) || isNaN(ddv)) { $('#dres', el).innerHTML = '<p class="card">Digite pelo menos um dia no formato: 49800, 50600, 50300</p>'; data = null; paint(); return; }
    const cap = lock ? start : Infinity, mk = n => ({ n, v: [], dead: null });
    const fs = mk('Estático'), fe = mk('EOD'), fi = mk('Intradiário');
    let peakC = start, fE = start - ddv, fI = start - ddv;
    days.forEach((d, i) => {
      fs.v.push(start - ddv); if (fs.dead == null && d.lo <= start - ddv) fs.dead = i;
      fe.v.push(fE); if (fe.dead == null && d.lo <= fE) fe.dead = i;
      fI = Math.max(fI, Math.min(d.hi - ddv, cap)); fi.v.push(fI); if (fi.dead == null && d.lo <= fI) fi.dead = i;
      if (d.cl > peakC) { peakC = d.cl; fE = Math.max(fE, Math.min(peakC - ddv, cap)); }
    });
    data = { days, start, ddv, floors: [fs, fe, fi] }; paint();
    const last = days[days.length - 1].cl;
    $('#dres', el).innerHTML = `<div class="tbl"><table class="data stack" style="margin-top:12px"><thead><tr><th>Tipo</th><th>Situação</th><th>Piso final</th><th>Espaço final</th></tr></thead><tbody>
      ${[fs, fe, fi].map(f => `<tr><td><strong>${f.n}</strong></td><td>${f.dead == null ? 'Conta viva' : `<span style="color:var(--bad);font-weight:700">Quebrou no dia ${f.dead + 1}</span>`}</td><td>${TP.fmt0(f.v[f.v.length - 1])}</td><td>${f.dead == null ? TP.fmt0(last - f.v[f.v.length - 1]) : '—'}</td></tr>`).join('')}
      </tbody></table></div><p class="small mute">Barras pretas: faixa do saldo em cada dia; traço: fechamento. Note como o piso do trailing intradiário sobe com picos que não foram realizados.</p>`;
  };
  $$('input,textarea', el).forEach(i => i.addEventListener('input', calc));
  $$('[data-p]', el).forEach(b => b.onclick = () => { $('#dt', el).value = DD_PRESETS[b.dataset.p]; calc(); });
  calc();
}

// ---------- expectativa e sequências ----------
function exp(el) {
  const s = TP.store.get('lab-exp', { wr: 45, pay: 2, risk: 250, n: 200, dd: 2000 });
  el.innerHTML = `<div class="grid g2"><div class="card"><div class="formgrid">
    ${field('ew', 'Taxa de acerto (%)', s.wr)}${field('ep', 'Payoff (ganho médio ÷ perda média)', s.pay)}${field('er', 'Risco por trade', s.risk)}${field('en', 'Nº de operações', s.n)}${field('ed', 'Drawdown da conta', s.dd)}
    </div><div id="eo" style="margin-top:16px"></div></div>
    <div class="card"><h3 style="margin-top:0">Chance de enfrentar pelo menos uma sequência de perdas</h3><div id="eb" class="bars"></div><p class="small mute" id="enote"></p></div></div>`;
  const calc = () => {
    const wr = num(el, 'ew') / 100, p = num(el, 'ep'), r = num(el, 'er'), n = Math.min(5000, Math.max(1, Math.round(num(el, 'en')))), ddv = num(el, 'ed');
    TP.store.set('lab-exp', { wr: $('#ew', el).value, pay: $('#ep', el).value, risk: $('#er', el).value, n: $('#en', el).value, dd: $('#ed', el).value });
    if ([wr, p, r, n].some(isNaN) || wr <= 0 || wr >= 1) { $('#eo', el).innerHTML = 'Preencha os campos (acerto entre 1 e 99%).'; return; }
    const e = wr * p - (1 - wr), be = 1 / (1 + p), pf = wr * p / (1 - wr), kelly = wr - (1 - wr) / p, lives = Math.floor(ddv / r);
    $('#eo', el).innerHTML = `<div class="grid g3">
      <div><span class="mute small">Expectativa</span><div class="kpi ${e > 0 ? '' : 'acc'}">${e >= 0 ? '+' : ''}${TP.fmt(e)}R</div><span class="small">${TP.money(e * r, '')} por trade · ${TP.money(e * r * n, '')} em ${n}</span></div>
      <div><span class="mute small">Acerto de equilíbrio</span><div class="kpi">${TP.pct(be)}</div><span class="small">você está ${wr >= be ? TP.fmt((wr - be) * 100, 1) + ' pts acima' : TP.fmt((be - wr) * 100, 1) + ' pts abaixo'}</span></div>
      <div><span class="mute small">Profit factor esperado</span><div class="kpi">${TP.fmt(pf)}</div><span class="small">Kelly: ${TP.pct(Math.max(0, kelly))} · 1/4 Kelly no DD: ${isNaN(ddv) ? '—' : TP.fmt0(Math.max(0, kelly) / 4 * ddv)}</span></div></div>`;
    const ks = [3, 4, 5, 6, 7, 8, 9, 10, 12, 15];
    $('#eb', el).innerHTML = ks.map(k => { const v = TP.pRun(n, k, 1 - wr); return `<div class="r"><span>${k}+ perdas${k === lives ? ' ← vidas' : ''}</span><div class="t"><span class="${k >= lives ? 'a' : ''}" style="width:${v * 100}%"></span></div><span>${TP.pct(v, v < .1 ? 1 : 0)}</span></div>`; }).join('');
    $('#enote', el).textContent = isNaN(ddv) ? '' : `Com risco de ${TP.fmt0(r)} e drawdown de ${TP.fmt0(ddv)} você aguenta ${lives} perdas seguidas. Barras em vermelhão: sequências que quebrariam a conta sozinhas, em ${n} operações.`;
  };
  $$('input', el).forEach(i => i.addEventListener('input', calc)); calc();
}

// ---------- Monte Carlo ----------
TP.lab = { pos: el => pos(el), dd: el => dd(el), exp: el => exp(el), mc: el => mc(el) };
TP.simOne = (o, rng = Math.random, path = null) => {
  let bal = 0, peak = 0, floor = -o.dd, trades = 0;
  for (let day = 1; day <= o.days; day++) {
    let dayRes = 0;
    for (let k = 0; k < o.perDay; k++) {
      if (o.daily && dayRes - o.risk < -o.daily) break;
      let r = (rng() < o.wr ? o.risk * o.rr : -o.risk) - o.cost;
      bal += r; dayRes += r; trades++; if (path) path.push(bal);
      if (bal <= floor) return { st: 'fail', day, trades };
      if (bal >= o.meta) return { st: 'pass', day, trades };
    }
    if (o.type === 'eod' && bal > peak) { peak = bal; let nf = peak - o.dd; if (o.lock) nf = Math.min(nf, 0); floor = Math.max(floor, nf); }
  }
  return { st: 'none', day: o.days, trades };
};
TP.simMany = (o, n) => {
  const r = { pass: 0, fail: 0, none: 0, tp: [], dp: [] };
  for (let i = 0; i < n; i++) { const x = TP.simOne(o); r[x.st]++; if (x.st === 'pass') { r.tp.push(x.trades); r.dp.push(x.day); } }
  const med = a => { if (!a.length) return NaN; a.sort((x, y) => x - y); return a[a.length >> 1]; };
  r.mt = med(r.tp); r.md = med(r.dp); return r;
};
function mc(el) {
  const s = TP.store.get('lab-mc', { wr: 45, rr: 2, risk: 250, meta: 3000, dd: 2000, type: 'eod', daily: 1000, perDay: 3, days: 60, cost: 0, lock: true });
  el.innerHTML = `<div class="grid g2"><div class="card"><div class="formgrid">
    ${field('mw', 'Taxa de acerto (%)', s.wr)}${field('mr', 'Payoff', s.rr)}${field('mk', 'Risco por trade', s.risk)}${field('mm', 'Meta de lucro', s.meta)}
    ${field('md', 'Drawdown', s.dd)}<div><label for="mt">Tipo de drawdown</label><select id="mt"><option value="eod"${s.type === 'eod' ? ' selected' : ''}>Trailing EOD</option><option value="estatico"${s.type !== 'eod' ? ' selected' : ''}>Estático</option></select></div>
    ${field('ml', 'Limite de perda diária (0 = sem)', s.daily)}${field('mp', 'Máx. trades por dia', s.perDay)}${field('my', 'Máx. de dias', s.days)}${field('mc2', 'Custo por trade', s.cost)}
    </div><label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:12px 0"><input type="checkbox" id="mlk" style="width:auto;min-height:0" ${s.lock ? 'checked' : ''}> Trailing trava no saldo inicial</label>
    <div class="row"><button class="btn acc" id="mgo">Simular 20.000 avaliações</button><button class="btn ghost" id="mcmp">Comparar riscos</button></div></div>
    <div><div id="mres" class="card"></div></div></div>
    <div class="chartbox" style="height:340px;margin-top:16px"><canvas id="mcv" style="height:100%" aria-label="40 caminhos simulados do saldo"></canvas></div>
    <p class="small mute">40 caminhos sorteados: cada linha é uma tentativa de avaliação, trade a trade. Linhas pretas foram aprovadas; em vermelhão, reprovadas. Resultados estatísticos não garantem o futuro.</p>
    <div id="mcmpo"></div>`;
  let paths = [], opts = null;
  const read = () => {
    const o = { wr: num(el, 'mw') / 100, rr: num(el, 'mr'), risk: num(el, 'mk'), meta: num(el, 'mm'), dd: num(el, 'md'), type: $('#mt', el).value, daily: num(el, 'ml') || 0, perDay: Math.max(1, num(el, 'mp') | 0), days: Math.min(400, Math.max(1, num(el, 'my') | 0)), cost: num(el, 'mc2') || 0, lock: $('#mlk', el).checked };
    TP.store.set('lab-mc', { ...o, wr: o.wr * 100 });
    return [o.wr, o.rr, o.risk, o.meta, o.dd].some(x => isNaN(x) || x <= 0) || o.wr >= 1 ? null : o;
  };
  const paint = TP.canvas($('#mcv', el), (c, w, h) => {
    if (!opts) return;
    const L = 8, R = 64, T = 12, B = 20, maxT = Math.max(10, ...paths.map(p => p.v.length));
    const lo = -opts.dd * 1.05, hi = opts.meta * 1.05, X = i => L + (w - L - R) * i / maxT, Y = v => T + (h - T - B) * (hi - v) / (hi - lo);
    c.fillStyle = TP.css('--mute'); c.strokeStyle = TP.css('--line');
    [[opts.meta, 'meta'], [0, 'início'], [-opts.dd, 'piso inicial']].forEach(([v, t]) => { c.beginPath(); c.moveTo(L, Y(v)); c.lineTo(w - R, Y(v)); c.stroke(); c.fillText(t, w - R + 6, Y(v) + 4); });
    c.fillText('trades →', L, h - 4);
    paths.forEach(p => { c.strokeStyle = p.st === 'pass' ? TP.css('--ink') : p.st === 'fail' ? '#ff4a1c' : TP.css('--mute'); c.globalAlpha = .55; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X(0), Y(0)); p.v.forEach((v, i) => c.lineTo(X(i + 1), Y(v))); c.stroke(); });
    c.globalAlpha = 1;
  });
  const run = () => {
    const o = read(); if (!o) { $('#mres', el).innerHTML = 'Preencha valores positivos (acerto entre 1 e 99%).'; return; }
    const r = TP.simMany(o, 20000), e = o.wr * o.rr - (1 - o.wr) - o.cost / o.risk;
    $('#mres', el).innerHTML = `<p class="mute small" style="margin-top:0">Expectativa: ${e >= 0 ? '+' : ''}${TP.fmt(e)}R por trade (já com custo) · ${TP.fmt(o.dd / o.risk, 1)} vidas</p>
      <div class="kpi" style="font-size:72px">${TP.pct(r.pass / 20000)}</div><p style="margin:0 0 10px;font-weight:600">das avaliações simuladas foram aprovadas</p>
      <div class="bars">${[['Aprovado', r.pass, ''], ['Reprovado', r.fail, 'a'], ['Sem resultado no prazo', r.none, '']].map(([t, v, cl]) => `<div class="r"><span>${t}</span><div class="t"><span class="${cl}" style="width:${v / 200}%"></span></div><span>${TP.pct(v / 20000)}</span></div>`).join('')}</div>
      <p class="small">${r.pass ? `Quem passou precisou, na mediana, de ${r.mt} trades (${r.md} dias).` : ''}</p>`;
    paths = []; for (let i = 0; i < 40; i++) { const v = []; const x = TP.simOne(o, Math.random, v); paths.push({ v, st: x.st }); }
    opts = o; paint(); TP.addXP(1);
  };
  $('#mgo', el).onclick = run;
  $('#mcmp', el).onclick = () => {
    const o = read(); if (!o) return;
    const mult = [0.5, 0.75, 1, 1.5, 2, 3], rows = mult.map(m => { const r = TP.simMany({ ...o, risk: o.risk * m }, 8000); return { risk: o.risk * m, p: r.pass / 8000, mt: r.mt }; });
    $('#mcmpo', el).innerHTML = `<h3>Mesmo trader, riscos diferentes</h3><div class="bars">${rows.map(x => `<div class="r"><span>Risco ${TP.fmt0(x.risk)}</span><div class="t"><span class="${x.risk === o.risk ? 'a' : ''}" style="width:${x.p * 100}%"></span></div><span>${TP.pct(x.p, 0)}</span></div>`).join('')}</div>
      <p class="small mute">Aprovação em 8.000 simulações para cada risco. Mediana de trades até aprovar: ${rows.map(x => TP.fmt0(x.risk) + ' → ' + (isNaN(x.mt) ? '—' : x.mt)).join(' · ')}.</p>`;
  };
  run();
}
})();
