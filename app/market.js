// Pregão simulado: dias de mercado gerados (MES, 5 min), operados candle a candle numa conta de avaliação.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;
const TICK = 0.25, PV = 5, COMM = 1.5, N = 78, PREV_SHOW = 30;

// ---------- gerador de dias (determinístico pela semente) ----------
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const snap = v => Math.round(v / TICK) * TICK;
function genDay(rng, open, kind) {
  const g = () => { let u = 0, v = 0; while (!u) u = rng(); while (!v) v = rng(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const sigma = 1.5 + rng() * 1.3, dir = kind === 'up' ? 1 : kind === 'down' ? -1 : 0, mu = dir * sigma * (0.28 + rng() * 0.2), phase = rng() * 6;
  let p = open, z = 0, center = open; const out = [];
  for (let i = 0; i < N; i++) {
    const tm = i < 6 ? 1.75 : i < 12 ? 1.3 : i < 24 ? 1 : i < 54 ? 0.62 : i < 66 ? 0.82 : 1.15, s = sigma * tm;
    const o = p, path = [];
    for (let k = 0; k < 8; k++) {
      z = 0.3 * z + g() * 0.95;
      const drift = dir ? mu * (i < 58 ? 1 : 0.35) * (1 + 0.9 * Math.sin(i / 4 + phase)) : -0.11 * (p - center);
      p += drift / 8 + s * z / Math.sqrt(8);
      path.push(snap(p));
    }
    if (!dir) center += g() * 0.35;
    p = path[7];
    const c = p, h = Math.max(o, ...path), l = Math.min(o, ...path);
    const v = Math.round(9000 * tm ** 1.3 * (0.7 + rng() * 0.6) * (1 + Math.abs(c - o) / s * 0.4));
    out.push({ o: snap(o), h, l, c, v, path });
  }
  return out;
}
const pickKind = rng => { const r = rng(); return r < .27 ? 'up' : r < .54 ? 'down' : 'rot'; };
function genPair(seed) {
  const rng = mulberry(seed);
  const base = snap(4600 + rng() * 1400);
  const prev = genDay(rng, base, pickKind(rng));
  const pdh = Math.max(...prev.map(c => c.h)), pdl = Math.min(...prev.map(c => c.l)), pdc = prev[N - 1].c;
  const kind = pickKind(rng);
  let gap = (rng() - .5) * 6;
  if (kind !== 'rot' && rng() < .45) gap = (kind === 'up' ? pdh - pdc : pdl - pdc) + (kind === 'up' ? 1 : -1) * (1 + rng() * 4);
  const today = genDay(rng, snap(pdc + gap), kind);
  // ajusta "abertura" do primeiro candle ao gap
  const events = [['ISM (indústria)', 6], ['Discurso de membro do Fed', 18], ['Estoques de petróleo', 12], ['Confiança do consumidor', 6]];
  const ev = rng() < .55 ? events[Math.floor(rng() * events.length)] : null;
  return { seed, prev, today, pdh, pdl, pdc, kind, ev: ev ? { name: ev[0], i: ev[1] } : null };
}
// Classificação do tipo de dia pelo que REALMENTE aconteceu (não pela intenção do gerador).
function realizedType(day) {
  const t = day.today, H = Math.max(...t.map(c => c.h)), L = Math.min(...t.map(c => c.l)), net = t[N - 1].c - t[0].o;
  let pv = 0, vv = 0, above = 0;
  t.forEach((c, i) => { pv += (c.h + c.l + c.c) / 3 * c.v; vv += c.v; if (i >= 12 && c.c > pv / vv) above++; });
  const frac = above / (N - 12);
  if (net > 0.45 * (H - L) && frac > 0.68) return 'up';
  if (net < -0.45 * (H - L) && frac < 0.32) return 'down';
  return 'rot';
}
const TYPES = { up: 'Tendência de alta', down: 'Tendência de baixa', rot: 'Rotação (lateral)' };
TP.genPair = genPair; TP.realizedType = realizedType; TP.DAYTYPES = TYPES;

// ---------- contas de avaliação ----------
const PRESETS = {
  eod50: { n: 'Avaliação 50k · trailing EOD', start: 50000, meta: 3000, dd: 2000, daily: 1000, type: 'eod' },
  intra50: { n: 'Avaliação 50k · trailing intradiário', start: 50000, meta: 3000, dd: 2500, daily: 0, type: 'intra' },
  stat50: { n: 'Avaliação 50k · drawdown estático', start: 50000, meta: 3000, dd: 2000, daily: 1000, type: 'static' },
  eod100: { n: 'Avaliação 100k · trailing EOD', start: 100000, meta: 6000, dd: 3000, daily: 2000, type: 'eod' }
};
const newAcct = key => { const p = PRESETS[key]; return { key, ...p, bal: p.start, floor: p.start - p.dd, peakClose: p.start, peakEq: p.start, days: 0, status: 'live', viol: 0 }; };
const newSeed = () => (Math.random() * 2 ** 31) | 0;
const fresh = () => ({ acct: newAcct('eod50'), day: { seed: newSeed(), idx: 1, pos: null, trades: [], dayStart: 50000, locked: false, guess: null, done: false, newsHit: false },
  stats: { attempts: 1, passes: 0, fails: 0, days: 0, guesses: 0, guessOk: 0, trades: 0, rsum: 0 },
  set: { risk: 150, stop: 4, rr: 2, speed: 600, vwap: true, ema: true, lv: true, toJournal: true, coach: true } });

TP.views.pregao = { title: 'Pregão simulado', render(el) {
  let S = TP.store.get('sim', null);
  if (!S || !S.acct || !S.day) S = fresh();
  let D = genPair(S.day.seed), timer = null, hover = -1;
  const save = () => TP.store.set('sim', S);
  const A = () => S.acct, Y = () => S.day;
  const last = () => D.today[Y().idx - 1];
  const timeOf = i => { const m = 9 * 60 + 30 + 5 * i; return Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0'); };
  const unreal = px => { const p = Y().pos; return p ? (px - p.entry) * p.dir * p.qty * PV : 0; };
  const qtyFor = () => Math.floor(S.set.risk / (S.set.stop * PV) + 1e-9);

  el.innerHTML = `<div class="row" style="justify-content:space-between;margin-top:20px"><h1 style="margin:0">Pregão simulado</h1>
      <span class="mute small">Micro S&P 500 (MES) · US$ 5 por ponto · candles de 5 min · horário de NY</span></div>
    <div class="sim">
      <div>
        <div class="chartbox"><canvas id="cv" aria-label="Gráfico de candles do dia simulado"></canvas></div>
        <div class="row" style="margin-top:10px">
          <button class="btn" id="step" title="Tecla →">Próximo candle →</button>
          <button class="btn ghost" id="play" title="Tecla P">▶ Reproduzir</button>
          <select id="speed" style="width:auto" aria-label="Velocidade">${[[1200, 'Lento'], [600, 'Normal'], [250, 'Rápido'], [70, 'Muito rápido']].map(([v, t]) => `<option value="${v}"${+S.set.speed === v ? ' selected' : ''}>${t}</option>`).join('')}</select>
          <label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" id="o-vwap" style="width:auto;min-height:0" ${S.set.vwap ? 'checked' : ''}>VWAP</label>
          <label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" id="o-ema" style="width:auto;min-height:0" ${S.set.ema ? 'checked' : ''}>EMA 20</label>
          <label style="display:flex;gap:6px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" id="o-lv" style="width:auto;min-height:0" ${S.set.lv ? 'checked' : ''}>Níveis</label>
        </div>
        <div class="mtrade"><button class="btn buy" id="mbuy">Comprar</button><button class="btn sell" id="msell">Vender</button><button class="btn ghost" id="mflat">Zerar</button></div>
        <p class="small mute">Teclas: → próximo candle · P reproduzir/pausar · B comprar · S vender · Z zerar. Candle vazado = alta; vermelhão = baixa. À esquerda, em cinza, o fim do pregão de ontem.</p>
        <div id="dayend"></div>
      </div>
      <aside class="panel" id="panel"></aside>
    </div>
    <details class="card" style="margin-top:16px"><summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center">Como usar o pregão simulado</summary>
      <ol><li>Antes de operar, observe os níveis: máxima (PDH), mínima (PDL) e fechamento (PDC) de ontem.</li>
      <li>Defina risco, stop em pontos e alvo em R. O número de contratos é calculado pelo risco, como na aula 1.10.</li>
      <li>Compre ou venda a mercado: você paga 1 tick de spread na entrada e US$ 1,50 de comissão por contrato.</li>
      <li>Stop e alvo ficam no "servidor": são executados automaticamente, mesmo no meio do candle. Stops podem sofrer até 2 ticks de slippage (mais, no candle de uma notícia).</li>
      <li>Você também pode entrar com ordem limitada ou stop pendente: escolha o tipo e o preço. O app avisa se a ordem estiver do lado errado do preço.</li>
      <li>Às 10:30 o app pergunta que tipo de dia você acha que é. No fim do dia você vê se acertou.</li>
      <li>As regras da conta são reais: tocar o piso reprova; bater o limite diário trava o dia; bater a meta aprova.</li>
      <li>Se houver notícia no calendário, estar posicionado no candle dela conta como violação de regra.</li></ol></details>`;
  const cv = $('#cv', el), panel = $('#panel', el);

  // ---------- indicadores ----------
  const indic = () => {
    const t = D.today, n = Y().idx; let pv = 0, vv = 0, e = null; const vw = [], em = [], k = 2 / 21;
    const prevC = D.prev.map(c => c.c);
    e = prevC.slice(-20).reduce((a, b) => a + b, 0) / 20;
    for (let i = 0; i < n; i++) { const c = t[i]; pv += (c.h + c.l + c.c) / 3 * c.v; vv += c.v; vw.push(pv / vv); e = c.c * k + e * (1 - k); em.push(e); }
    const emPrev = []; let e2 = prevC.slice(0, 20).reduce((a, b) => a + b, 0) / 20;
    D.prev.forEach((c, i) => { if (i >= 20) e2 = c.c * k + e2 * (1 - k); emPrev.push(e2); });
    const orh = n >= 3 ? Math.max(t[0].h, t[1].h, t[2].h) : null, orl = n >= 3 ? Math.min(t[0].l, t[1].l, t[2].l) : null;
    return { vw, em, emPrev: emPrev.slice(-PREV_SHOW), orh, orl };
  };

  // ---------- desenho ----------
  const paint = TP.canvas(cv, (c, w, h) => {
    const n = Y().idx, narrow = w < 700, win = 44, ts = narrow ? Math.max(0, n - win + 4) : 0;
    const PS = narrow ? (ts > 0 ? 0 : 8) : PREV_SHOW, gap = PS ? 2 : 0, off = PS + gap;
    const prev = PS ? D.prev.slice(-PS) : [], today = D.today.slice(ts, n), ind = indic();
    const slots = off + (narrow ? win : N), R = narrow ? 62 : 70, Lm = 6, T = 26, B = 24, cw = (w - R - Lm) / slots;
    const vis = [...prev, ...today], pos = Y().pos;
    let hi = Math.max(...vis.map(x => x.h)), lo = Math.min(...vis.map(x => x.l));
    const near = v => v <= hi + (hi - lo) * .6 && v >= lo - (hi - lo) * .6;
    [D.pdh, D.pdl, D.pdc].forEach(v => { if (near(v)) { hi = Math.max(hi, v); lo = Math.min(lo, v); } });
    if (pos) { hi = Math.max(hi, pos.stop, pos.tgt); lo = Math.min(lo, pos.stop, pos.tgt); }
    if (Y().pend) { hi = Math.max(hi, Y().pend.px); lo = Math.min(lo, Y().pend.px); }
    const pad = (hi - lo) * .06 + 1; hi += pad; lo -= pad;
    const X = i => Lm + cw * (i + .5), Yp = v => T + (h - T - B) * (hi - v) / (hi - lo);
    const ink = TP.css('--ink'), mute = TP.css('--mute'), line = TP.css('--line'), ok = TP.css('--ok'), acc = '#ff4a1c', bg = TP.css('--bg');
    // grade de preços
    const stepP = [1, 2, 2.5, 5, 10, 20, 25, 50].find(s => (hi - lo) / s < 9) || 100;
    c.textAlign = 'left'; c.fillStyle = mute; c.strokeStyle = line; c.lineWidth = 1;
    for (let v = Math.ceil(lo / stepP) * stepP; v <= hi; v += stepP) { const y = Yp(v); c.beginPath(); c.moveTo(Lm, y); c.lineTo(w - R, y); c.stroke(); c.fillText(TP.fmt(v, 2), w - R + 6, y + 4); }
    // separador de ontem/hoje e horas
    const XT = i => X(off + i - ts), x0 = PS ? Lm + cw * (PS + 1) : Lm;
    if (PS) { c.strokeStyle = mute; c.setLineDash([2, 4]); c.beginPath(); c.moveTo(x0, T); c.lineTo(x0, h - B); c.stroke(); c.setLineDash([]); c.fillStyle = mute; c.textAlign = 'center'; c.fillText('ontem', Lm + cw * PS / 2, h - 7); }
    c.fillStyle = mute; c.textAlign = 'center';
    for (let i = 0; i <= N; i += narrow ? 6 : 12) if (i >= ts && XT(i) < w - R) c.fillText(timeOf(i), XT(i) - cw / 2, h - 7);
    // evento de notícia
    if (D.ev && D.ev.i >= ts) { const xe = XT(D.ev.i); c.fillStyle = 'rgba(255,74,28,.12)'; c.fillRect(xe - cw / 2, T, cw, h - T - B); c.fillStyle = acc; c.textAlign = 'left'; c.fillText('Notícia ' + timeOf(D.ev.i), xe + cw, T + 12); }
    // níveis
    const labels = [], used = [], spot = y => { let t = y; for (let k = 0; k < 6 && used.some(u => Math.abs(u - t) < 12); k++) t -= 12; used.push(t); return t; };
    const hline = (v, txt, col, dash, from = 0) => {
      if (v > hi || v < lo) { c.fillStyle = col; c.textAlign = 'right'; c.fillText(txt + (v > hi ? ' ↑' : ' ↓'), w - R - 4, v > hi ? T + 12 : h - B - 4); return; }
      const y = Yp(v); c.strokeStyle = col; c.setLineDash(dash); c.lineWidth = 1.3; c.beginPath(); c.moveTo(from || Lm, y); c.lineTo(w - R, y); c.stroke(); c.setLineDash([]); labels.push([txt, col, spot(y - 4)]); };
    if (S.set.lv) {
      hline(D.pdh, 'PDH ' + TP.fmt(D.pdh), mute, [5, 4]); hline(D.pdl, 'PDL ' + TP.fmt(D.pdl), mute, [5, 4]); hline(D.pdc, 'PDC ' + TP.fmt(D.pdc), mute, [1, 4]);
      if (ind.orh != null) { hline(ind.orh, 'OR máx', ink, [3, 3], x0); hline(ind.orl, 'OR mín', ink, [3, 3], x0); }
    }
    // candles
    const bw = Math.max(1, Math.min(12, cw * .62));
    vis.forEach((k, j) => {
      const x = j < prev.length ? X(j) : XT(ts + j - prev.length), up = k.c >= k.o, old = j < prev.length;
      c.globalAlpha = old ? .35 : 1; c.strokeStyle = up ? ink : acc; c.fillStyle = up ? bg : acc; c.lineWidth = 1;
      c.beginPath(); c.moveTo(x, Yp(k.h)); c.lineTo(x, Yp(k.l)); c.stroke();
      const y1 = Yp(Math.max(k.o, k.c)), y2 = Yp(Math.min(k.o, k.c)), hh = Math.max(1, y2 - y1);
      c.fillRect(x - bw / 2, y1, bw, hh); c.strokeRect(x - bw / 2 + .5, y1 + .5, bw - 1, Math.max(0, hh - 1));
    });
    c.globalAlpha = 1;
    // indicadores
    const poly = (arr, off, col, wd) => { if (!arr.length) return; c.strokeStyle = col; c.lineWidth = wd; c.beginPath(); arr.forEach((v, i) => i ? c.lineTo(X(off + i), Yp(v)) : c.moveTo(X(off + i), Yp(v))); c.stroke(); };
    const em = ind.em.slice(ts), vw = ind.vw.slice(ts);
    if (S.set.ema) { if (PS) { c.globalAlpha = .35; poly(ind.emPrev.slice(-PS), 0, mute, 1.5); c.globalAlpha = 1; } poly(em, off, mute, 1.5); if (em.length) { c.fillStyle = mute; c.textAlign = 'left'; c.fillText('EMA 20', XT(n) + 4, Yp(em[em.length - 1]) + 12); } }
    if (S.set.vwap && vw.length) { poly(vw, off, ok, 2.2); c.fillStyle = ok; c.textAlign = 'left'; c.fillText('VWAP', XT(n) + 4, Yp(vw[vw.length - 1]) - 4); }
    // trades do dia
    Y().trades.forEach(t => {
      [[t.i0, t.entry, t.dir > 0 ? '▲' : '▼', ink], [t.i1, t.exit, '●', t.pnl >= 0 ? ok : acc]].forEach(([i, v, s, col]) => { if (i < ts) return; c.fillStyle = col; c.textAlign = 'center'; c.font = '13px sans-serif'; c.fillText(s, XT(i), Yp(v) + (s === '▲' ? 16 : s === '▼' ? -8 : 4)); });
    });
    c.font = '12px ' + TP.css('--b');
    const pend = Y().pend;
    if (pend) hline(pend.px, (pend.dir > 0 ? 'Compra ' : 'Venda ') + (pend.type === 'lim' ? 'limitada ' : 'stop ') + TP.fmt(pend.px), ink, [8, 3, 2, 3], Math.max(Lm, XT(pend.i) - cw / 2));
    if (pos) {
      const xs = Math.max(Lm, XT(pos.i0) - cw / 2);
      hline(pos.entry, (pos.dir > 0 ? 'Compra ' : 'Venda ') + pos.qty + ' @ ' + TP.fmt(pos.entry), ink, [], xs);
      hline(pos.stop, 'Stop ' + TP.fmt(pos.stop), acc, [], xs);
      hline(pos.tgt, 'Alvo ' + TP.fmt(pos.tgt), ok, [], xs);
    }
    // preço atual
    c.font = '12px ' + TP.css('--b'); c.textAlign = 'right'; labels.forEach(([txt, col, y]) => { const tw = c.measureText(txt).width; c.fillStyle = bg; c.globalAlpha = .85; c.fillRect(w - R - 6 - tw, y - 11, tw + 4, 14); c.globalAlpha = 1; c.fillStyle = col; c.fillText(txt, w - R - 4, y); });
    const lp = last().c, yl = Yp(lp); c.fillStyle = ink; c.fillRect(w - R + 1, yl - 9, R - 2, 18); c.fillStyle = bg; c.textAlign = 'left'; c.fillText(TP.fmt(lp, 2), w - R + 6, yl + 4);
    // legenda de hover
    c.textAlign = 'left'; c.fillStyle = mute;
    let info = `Hoje ${timeOf(Y().idx - 1)} · último ${TP.fmt(lp)}`;
    if (hover >= 0) { const j = hover, k = j < prev.length ? prev[j] : today[j - prev.length]; if (k) info = (j < prev.length ? 'Ontem' : 'Hoje ' + timeOf(ts + j - prev.length)) + ` · A ${TP.fmt(k.o)} · M ${TP.fmt(k.h)} · m ${TP.fmt(k.l)} · F ${TP.fmt(k.c)} · vol ${TP.fmt0(k.v)}`; }
    c.fillText(info, Lm + 4, 16);
    cv._map = { cw, prevLen: prev.length, Lm, gap, todayLen: today.length };
  });
  cv.addEventListener('pointermove', e => {
    const m = cv._map; if (!m) return; const r = cv.getBoundingClientRect(), slot = Math.floor((e.clientX - r.left - m.Lm) / m.cw);
    const j = slot < m.prevLen ? slot : slot - m.gap; const nh = j >= 0 && j < m.prevLen + m.todayLen && !(slot >= m.prevLen && slot < m.prevLen + m.gap) ? j : -1;
    if (nh !== hover) { hover = nh; paint(); }
  });
  cv.addEventListener('pointerleave', () => { hover = -1; paint(); });

  // ---------- motor da conta ----------
  const log = (msg) => { Y().log = [msg, ...(Y().log || [])].slice(0, 60); };
  const updFloorIntra = eq => { const a = A(); if (a.type !== 'intra') return; if (eq > a.peakEq) { a.peakEq = eq; a.floor = Math.max(a.floor, Math.min(a.peakEq - a.dd, a.start)); } };
  const closePos = (px, why) => {
    const p = Y().pos; if (!p) return;
    const gross = (px - p.entry) * p.dir * p.qty * PV, fee = COMM * p.qty, pnl = gross - fee, risk = Math.abs(p.entry - p.stop0) * p.qty * PV;
    A().bal += pnl; const r = risk ? pnl / risk : 0;
    const t = { i0: p.i0, i1: Y().idx - 1, dir: p.dir, qty: p.qty, entry: p.entry, stop: p.stop0, exit: px, pnl, r, why, setup: p.setup, plan: p.plan };
    Y().trades.push(t); Y().pos = null;
    S.stats.trades++; S.stats.rsum += r;
    log(`${timeOf(t.i1)} · ${why}: ${p.dir > 0 ? 'compra' : 'venda'} ${p.qty} MES ${TP.fmt(p.entry)} → ${TP.fmt(px)} = ${TP.money(pnl)} (${r >= 0 ? '+' : ''}${TP.fmt(r)}R)`);
    if (S.set.toJournal && TP.journalAdd) TP.journalAdd({ d: TP.today(), hora: timeOf(t.i0), c: 'MES', dir: p.dir > 0 ? 'Compra' : 'Venda', setup: p.setup || 'Pregão simulado', q: p.qty, e: p.entry, s: p.stop0, x: px, fee, plan: p.plan ?? 'Sim', emo: '', note: 'Dia simulado ' + (S.stats.days + 1) + ' · ' + why, sim: 1, mae: Math.max(p.mae || 0, (p.entry - px) * p.dir), mfe: Math.max(p.mfe || 0, (px - p.entry) * p.dir) });
    if (r > 0) TP.addXP(3); else TP.save();
    checkMeta();
  };
  const checkMeta = () => { const a = A(); if (a.status === 'live' && !Y().pos && a.bal - a.start >= a.meta) { a.status = 'pass'; S.stats.passes++; stop(); log('META ATINGIDA. Avaliação aprovada!'); TP.addXP(150); TP.toast('Avaliação aprovada! +150 XP', 4000); } };
  const fail = (px, why) => { closePos(px, why); A().hist = [...(A().hist || []), { b: A().bal, f: A().floor }].slice(-60); A().status = 'fail'; S.stats.fails++; stop(); log('CONTA REPROVADA: ' + why); TP.toast('Conta reprovada: ' + why, 4000); };
  // processa o candle idx (já revelado) ponto a ponto
  const processCandle = i => {
    const k = D.today[i], pts = [k.o, ...k.path], a = A(), y = Y();
    for (const px of pts) {
      const o = y.pend;
      if (o && !y.pos && !y.locked) {
        const hit = o.type === 'lim' ? (o.dir > 0 ? px <= o.px : px >= o.px) : (o.dir > 0 ? px >= o.px : px <= o.px);
        if (hit) { y.pend = null; const fill = o.type === 'lim' ? o.px : (o.dir > 0 ? Math.min(Math.max(px, o.px), o.px + 2 * TICK) : Math.max(Math.min(px, o.px), o.px - 2 * TICK)); openPos(o.dir, fill, o.qty, o.setup, o.plan, o.type === 'lim' ? 'limitada executada' : 'stop executado'); }
      }
      const p = y.pos;
      if (p) {
        p.mae = Math.max(p.mae || 0, (p.entry - px) * p.dir); p.mfe = Math.max(p.mfe || 0, (px - p.entry) * p.dir);
        if ((p.dir > 0 && px <= p.stop) || (p.dir < 0 && px >= p.stop)) { const cap = D.ev && i === D.ev.i ? Infinity : 2 * TICK; closePos(p.dir > 0 ? Math.max(Math.min(px, p.stop), p.stop - cap) : Math.min(Math.max(px, p.stop), p.stop + cap), p.stop === p.entry ? 'Stop no zero' : 'Stop'); }
        else if ((p.dir > 0 && px >= p.tgt) || (p.dir < 0 && px <= p.tgt)) closePos(p.tgt, 'Alvo');
      }
      const eq = a.bal + unreal(px);
      updFloorIntra(eq);
      if (eq <= a.floor) { fail(px, 'saldo tocou o piso de ' + TP.fmt0(a.floor)); return; }
      if (a.daily && eq - y.dayStart <= -a.daily && !y.locked) { closePos(px, 'Limite diário'); y.locked = true; log('Limite de perda diária atingido: dia travado.'); TP.toast('Limite diário atingido. Você não pode mais operar hoje.'); }
    }
    if (D.ev && i === D.ev.i && y.pos && !y.newsHit) { y.newsHit = true; a.viol++; log(`VIOLAÇÃO: posição aberta durante a notícia (${D.ev.name}). Em muitas mesas isso reprova a conta.`); TP.toast('Violação: posicionado durante a notícia', 3500); }
  };
  const endDay = () => {
    const a = A(), y = Y(); if (y.done) return;
    if (y.pos) closePos(last().c, 'Zeragem de fim de dia');
    y.pend = null; y.done = true; stop();
    if (a.status === 'live') {
      if (a.type === 'eod' && a.bal > a.peakClose) { a.peakClose = a.bal; a.floor = Math.max(a.floor, Math.min(a.peakClose - a.dd, a.start)); }
      if (a.type === 'intra') a.peakEq = Math.max(a.peakEq, a.bal);
    }
    a.hist = [...(a.hist || []), { b: a.bal, f: a.floor }].slice(-60);
    a.days++; S.stats.days++; TP.bump('sim');
    const real = realizedType(D);
    if (y.guess) { S.stats.guesses++; if (y.guess === real) { S.stats.guessOk++; TP.addXP(15); } }
    y.real = real; TP.save(); save(); render();
  };
  const advance = () => {
    const y = Y(); if (y.done) return;
    if (A().status !== 'live') { stop(); return; }
    if (y.idx >= N) { endDay(); return; }
    y.idx++; processCandle(y.idx - 1);
    if (y.idx === 13 && !y.guess) { stop(); log('10:30 · Que tipo de dia é este? Responda no painel.'); }
    if (y.idx >= N && A().status === 'live') { endDay(); return; }
    save(); render();
  };
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } const b = $('#play', el); if (b) b.textContent = '▶ Reproduzir'; };
  const play = () => { if (timer) { stop(); return; } if (Y().done || A().status !== 'live') return; timer = setInterval(() => { if (!document.body.contains(cv)) { stop(); return; } advance(); }, +S.set.speed); $('#play', el).textContent = '❚❚ Pausar'; };
  const enter = dir => {
    const a = A(), y = Y();
    if (a.status !== 'live') return TP.toast('A conta não está ativa. Comece uma nova avaliação.');
    if (y.done) return TP.toast('O pregão acabou. Vá para o próximo dia.');
    if (y.locked) return TP.toast('Dia travado pelo limite de perda diária.');
    if (y.pos) return TP.toast('Você já está posicionado. Zere antes de abrir outra operação.');
    if (y.pend) return TP.toast('Já existe uma ordem pendente. Cancele-a antes de enviar outra.');
    const qty = qtyFor(); if (qty < 1) return TP.toast('Com esse risco e stop não cabe nenhum contrato. Aumente o risco ou diminua o stop.');
    if (qty > 50) return TP.toast('Limite da mesa: 50 micros.');
    const setup = $('#t-setup', el)?.value || 'Pregão simulado', plan = $('#t-plan', el)?.value || 'Sim';
    const otype = S.set.otype || 'mkt';
    if (otype !== 'mkt') {
      const lp = TP.parseNum($('#t-px', el)?.value), cur = last().c;
      if (isNaN(lp)) return TP.toast('Digite o preço da ordem.');
      const p2 = snap(lp), nm = (dir > 0 ? 'Compra ' : 'Venda ') + (otype === 'lim' ? 'limitada' : 'stop');
      const okSide = otype === 'lim' ? (dir > 0 ? p2 < cur : p2 > cur) : (dir > 0 ? p2 > cur : p2 < cur);
      if (!okSide) return TP.toast(`${nm} precisa ficar ${(otype === 'lim') === (dir > 0) ? 'ABAIXO' : 'ACIMA'} do preço atual (${TP.fmt(cur)}). Reveja a aula 1.7.`, 4200);
      y.pend = { dir, type: otype, px: p2, qty, setup, plan, i: y.idx - 1 };
      log(`${timeOf(y.idx - 1)} · Ordem pendente: ${nm} de ${qty} MES em ${TP.fmt(p2)}`);
      save(); render(); return;
    }
    openPos(dir, last().c + dir * TICK, qty, setup, plan, '1 tick de spread');
    save(); render();
  };
  const openPos = (dir, px, qty, setup, plan, how) => {
    const y = Y(), st = px - dir * S.set.stop, tg = px + dir * S.set.stop * S.set.rr;
    y.pos = { dir, qty, entry: px, stop: snap(st), stop0: snap(st), tgt: snap(tg), i0: y.idx - 1, setup, plan };
    log(`${timeOf(y.idx - 1)} · ${dir > 0 ? 'Compra' : 'Venda'} de ${qty} MES a ${TP.fmt(px)} (${how}) · stop ${TP.fmt(st)} · alvo ${TP.fmt(tg)} · risco ${TP.money(qty * S.set.stop * PV)}`);
  };
  const cancelPend = () => { if (!Y().pend) return; log(`${timeOf(Y().idx - 1)} · Ordem pendente cancelada`); Y().pend = null; save(); render(); };
  const flat = () => { if (!Y().pos) return; closePos(last().c, 'Zerado manualmente'); save(); render(); };
  const be = () => { const p = Y().pos; if (!p) return; const ok = p.dir > 0 ? last().c > p.entry : last().c < p.entry; if (!ok) return TP.toast('Só dá para mover o stop para o zero com o trade no lucro.'); p.stop = p.entry; log(`${timeOf(Y().idx - 1)} · Stop movido para o zero (${TP.fmt(p.entry)})`); save(); render(); };
  const nextDay = () => { stop(); S.day = { seed: newSeed(), idx: 1, pos: null, trades: [], dayStart: A().bal, locked: false, guess: null, done: false, newsHit: false, log: [] }; D = genPair(S.day.seed); processCandle(0); save(); render(); };
  const newEval = key => { stop(); S.acct = newAcct(key || A().key); S.stats.attempts++; S.day = { seed: newSeed(), idx: 1, pos: null, trades: [], dayStart: S.acct.bal, locked: false, guess: null, done: false, newsHit: false, log: [] }; D = genPair(S.day.seed); processCandle(0); save(); render(); };

  // ---------- modo treinador: aponta setups do curso no candle atual ----------
  const hint = () => {
    const n = Y().idx, t = D.today, k = t[n - 1], ind = indic(), vw = ind.vw, em = ind.em; if (n < 4) return '';
    const out = [];
    if (n >= 7) {
      const above = t.slice(n - 7, n - 1).every((c, i) => c.c > vw[n - 7 + i]), below = t.slice(n - 7, n - 1).every((c, i) => c.c < vw[n - 7 + i]);
      const rising = vw[n - 1] > vw[n - 7], falling = vw[n - 1] < vw[n - 7], zoneL = Math.min(vw[n - 1], em[n - 1]), zoneH = Math.max(vw[n - 1], em[n - 1]);
      if (above && rising && k.l <= zoneH + .5 && k.c > zoneH && k.c > k.o) out.push(['Setup 1 · pullback de compra', `Tendência de alta acima da VWAP e o candle recuou até a zona VWAP/EMA 20 e fechou acima. Gatilho: compra acima de ${TP.fmt(k.h + .25)}; stop abaixo de ${TP.fmt(k.l - .5)}.`]);
      if (below && falling && k.h >= zoneL - .5 && k.c < zoneL && k.c < k.o) out.push(['Setup 1 · pullback de venda', `Tendência de baixa abaixo da VWAP e o candle subiu até a zona VWAP/EMA 20 e fechou abaixo. Gatilho: venda abaixo de ${TP.fmt(k.l - .25)}; stop acima de ${TP.fmt(k.h + .5)}.`]);
    }
    if (ind.orh != null && n >= 4 && n <= 30) {
      const prevMax = Math.max(...t.slice(3, n - 1).map(c => c.c), -Infinity), prevMin = Math.min(...t.slice(3, n - 1).map(c => c.c), Infinity);
      if (k.c > ind.orh && prevMax <= ind.orh) out.push(['Setup 2 · rompimento do OR para cima', `Primeiro fechamento acima da máxima do opening range (${TP.fmt(ind.orh)}). Stop no meio do OR: ${TP.fmt(snap((ind.orh + ind.orl) / 2))}. Altura do OR: ${TP.fmt(ind.orh - ind.orl)} pts.`]);
      if (k.c < ind.orl && prevMin >= ind.orl) out.push(['Setup 2 · rompimento do OR para baixo', `Primeiro fechamento abaixo da mínima do opening range (${TP.fmt(ind.orl)}). Stop no meio do OR: ${TP.fmt(snap((ind.orh + ind.orl) / 2))}.`]);
    }
    if (k.h > D.pdh && k.c < D.pdh) out.push(['Setup 4 · falso rompimento do PDH', `O preço passou da máxima de ontem (${TP.fmt(D.pdh)}) e fechou de volta abaixo. Gatilho: venda abaixo de ${TP.fmt(k.l - .25)}; stop acima de ${TP.fmt(k.h + .25)}; alvo 1 na VWAP (${TP.fmt(vw[n - 1])}).`]);
    if (k.l < D.pdl && k.c > D.pdl) out.push(['Setup 4 · falso rompimento do PDL', `O preço perdeu a mínima de ontem (${TP.fmt(D.pdl)}) e fechou de volta acima. Gatilho: compra acima de ${TP.fmt(k.h + .25)}; stop abaixo de ${TP.fmt(k.l - .25)}; alvo 1 na VWAP (${TP.fmt(vw[n - 1])}).`]);
    if (n - 1 >= 24 && n - 1 < 48 && out.length) out.push(['Cuidado', 'Horário de almoço: sinais costumam falhar mais. O plano do curso evita esta janela.']);
    if (D.ev && D.ev.i - (n - 1) > 0 && D.ev.i - (n - 1) <= 2) out.push(['Notícia chegando', `${D.ev.name} às ${timeOf(D.ev.i)}. Não abra posição agora; se estiver posicionado, zere antes.`]);
    return out.map(([h, d]) => `<div class="pos" style="border-left:4px solid var(--ok)"><strong>${h}</strong><br>${d}</div>`).join('');
  };

  // ---------- treinador: análise do dia ----------
  const coach = y => {
    const T = y.trades, notes = [], good = [];
    if (!T.length) return `<p class="small">${y.real === 'rot' ? 'Dia de rotação sem operar: às vezes não operar é a melhor decisão.' : 'Nenhuma operação. Num dia de tendência, procure pullbacks a favor do movimento (aula 2.6).'}</p>`;
    const lunch = T.filter(t => t.i0 >= 24 && t.i0 < 48).length;
    if (lunch) notes.push(`${lunch} entrada(s) no horário do almoço (11:30–13:30), quando o mercado costuma serrar.`);
    if (y.real !== 'rot') { const against = T.filter(t => (y.real === 'up' ? -1 : 1) === t.dir).length; if (against) notes.push(`${against} operação(ões) contra a tendência do dia. Em dia de tendência, opere a favor.`); else good.push('Todas as operações foram a favor da tendência do dia.'); }
    let rev = 0; for (let i = 1; i < T.length; i++) if (T[i - 1].pnl < 0 && T[i].i0 - T[i - 1].i1 <= 1) rev++;
    if (rev) notes.push(`${rev} entrada(s) logo depois de um stop (até 5 min). Cuidado com revenge trading.`);
    if (T.length > 4) notes.push(`${T.length} operações no dia: provável overtrading. O plano do curso sugere no máximo 3 a 4.`);
    const imp = T.filter(t => t.plan === 'Não' || t.setup === 'Sem setup (impulso)').length;
    if (imp) notes.push(`${imp} operação(ões) marcadas fora do plano ou sem setup.`);
    if (y.newsHit) notes.push('Você estava posicionado durante a notícia.');
    const quick = T.filter(t => t.pnl > 0 && t.why === 'Zerado manualmente' && t.r < 0.8).length;
    if (quick) notes.push(`${quick} ganho(s) realizado(s) manualmente antes de 0,8R: cuidado com o medo de deixar o trade trabalhar.`);
    const losses = T.filter(t => t.r < -1.3).length;
    if (losses) notes.push(`${losses} perda(s) maiores que 1,3R por slippage: stops em movimentos rápidos custam mais que o planejado.`);
    if (!notes.length) good.push('Nenhum erro clássico detectado. Agora confira se cada entrada tinha contexto, nível e gatilho.');
    return `<div style="margin:10px 0">${good.map(g => `<div class="fb ok" style="margin:6px 0">${esc(g)}</div>`).join('')}${notes.map(n => `<div class="fb no" style="margin:6px 0">${esc(n)}</div>`).join('')}</div>`;
  };

  // ---------- painel ----------
  const render = () => {
    const a = A(), y = Y(), lp = last().c, ur = unreal(lp), eq = a.bal + ur, dayP = eq - y.dayStart, prog = Math.max(0, Math.min(1, (a.bal - a.start) / a.meta));
    const qty = qtyFor(), p = y.pos;
    panel.innerHTML = `
      <div><select id="preset" aria-label="Tipo de conta">${Object.entries(PRESETS).map(([k, v]) => `<option value="${k}"${k === a.key ? ' selected' : ''}>${v.n}</option>`).join('')}</select></div>
      ${a.status !== 'live' ? `<div class="fb ${a.status === 'pass' ? 'ok' : 'no'}" style="margin:0"><strong>${a.status === 'pass' ? 'Avaliação aprovada!' : 'Conta reprovada.'}</strong> ${a.status === 'pass' ? 'Agora tente de novo: consistência é passar várias vezes.' : 'Revise o diário: o que levou a isso? Tamanho? Revenge? Notícia?'}<br><button class="btn sm" id="neweval" style="margin-top:8px">Nova avaliação</button></div>` : ''}
      <div class="acct">
        <div><span class="mute">Saldo</span><b>${TP.fmt0(a.bal)}</b></div>
        <div><span class="mute">Resultado do dia</span><b style="color:${dayP < 0 ? 'var(--bad)' : 'inherit'}">${dayP >= 0 ? '+' : '−'}${TP.fmt0(Math.abs(dayP))}</b></div>
        <div><span class="mute">Piso (${a.type === 'eod' ? 'trailing EOD' : a.type === 'intra' ? 'trailing intradiário' : 'estático'})</span><b>${TP.fmt0(a.floor)}</b></div>
        <div><span class="mute">Espaço até o piso</span><b style="color:${eq - a.floor < a.dd * .35 ? 'var(--bad)' : 'inherit'}">${TP.fmt0(eq - a.floor)}</b></div>
      </div>
      <div><div class="row small" style="justify-content:space-between"><span>Meta ${TP.fmt0(a.meta)}</span><span>${TP.fmt0(a.bal - a.start)} (${Math.round(prog * 100)}%)</span></div><div class="pbar"><span style="width:${prog * 100}%"></span></div>
      <p class="small mute" style="margin:6px 0 0">Dia ${a.days + 1} da avaliação · ${timeOf(y.idx - 1)} NY${a.daily ? ' · limite diário ' + TP.fmt0(a.daily) : ''}${a.viol ? ' · <span style="color:var(--bad)">' + a.viol + ' violação(ões) de notícia</span>' : ''}</p></div>
      ${D.ev ? `<div class="pos"><strong>Calendário:</strong> ${esc(D.ev.name)} às ${timeOf(D.ev.i)} ET. Não esteja posicionado nesse candle.</div>` : '<div class="pos"><strong>Calendário:</strong> sem notícias de alto impacto durante o pregão.</div>'}
      ${S.set.coach && !y.done && a.status === 'live' ? hint() : ''}
      ${y.idx >= 13 && !y.guess && !y.done ? `<div class="pos" style="border:2px solid var(--acc)"><strong>São 10:30. Que tipo de dia parece ser?</strong><div class="grid" style="margin-top:8px;gap:6px">${Object.entries(TYPES).map(([k, t]) => `<button class="btn ghost sm" data-g="${k}">${t}</button>`).join('')}</div></div>` : ''}
      ${p ? `<div class="pos"><strong>${p.dir > 0 ? 'Comprado' : 'Vendido'} ${p.qty} MES @ ${TP.fmt(p.entry)}</strong><br>Stop ${TP.fmt(p.stop)} · Alvo ${TP.fmt(p.tgt)}<br>Resultado aberto: <strong style="color:${ur < 0 ? 'var(--bad)' : 'var(--ok)'}">${TP.money(ur)}</strong> (${TP.fmt(ur / (Math.abs(p.entry - p.stop0) * p.qty * PV))}R)
          <div class="row" style="margin-top:8px"><button class="btn sm" id="flat">Zerar (Z)</button><button class="btn ghost sm" id="be">Stop no zero</button></div></div>`
        : `<div class="formgrid" style="grid-template-columns:1fr 1fr 1fr">
          <div><label for="t-risk">Risco US$</label><input id="t-risk" inputmode="decimal" value="${S.set.risk}"></div>
          <div><label for="t-stop">Stop pts</label><input id="t-stop" inputmode="decimal" value="${S.set.stop}"></div>
          <div><label for="t-rr">Alvo (R)</label><input id="t-rr" inputmode="decimal" value="${S.set.rr}"></div></div>
          <div class="formgrid" style="grid-template-columns:1fr 1fr">
          <div><label for="t-otype">Tipo de ordem</label><select id="t-otype"><option value="mkt"${(S.set.otype || 'mkt') === 'mkt' ? ' selected' : ''}>A mercado</option><option value="lim"${S.set.otype === 'lim' ? ' selected' : ''}>Limitada</option><option value="stp"${S.set.otype === 'stp' ? ' selected' : ''}>Stop</option></select></div>
          <div><label for="t-px">Preço da ordem</label><input id="t-px" inputmode="decimal" value="${(S.set.otype || 'mkt') === 'mkt' ? '' : TP.fmt(lp)}" ${(S.set.otype || 'mkt') === 'mkt' ? 'disabled placeholder="a mercado"' : ''}></div></div>
          ${y.pend ? `<div class="pos"><strong>Ordem pendente:</strong> ${y.pend.dir > 0 ? 'compra' : 'venda'} ${y.pend.type === 'lim' ? 'limitada' : 'stop'} de ${y.pend.qty} em ${TP.fmt(y.pend.px)} <button class="btn ghost sm" id="cancel" style="margin-top:6px">Cancelar ordem</button></div>` : ''}
          <div class="formgrid" style="grid-template-columns:1fr 1fr">
          <div><label for="t-setup">Setup</label><select id="t-setup">${['Pullback VWAP/EMA', 'Rompimento do OR', 'Rompimento e reteste', 'Falso rompimento', 'Sem setup (impulso)'].map(s => `<option>${s}</option>`).join('')}</select></div>
          <div><label for="t-plan">Dentro do plano?</label><select id="t-plan"><option>Sim</option><option>Não</option></select></div></div>
          <p class="small" style="margin:0">${qty} contrato(s) · risco real ${TP.money(qty * S.set.stop * PV)} · ${a.dd ? TP.fmt((eq - a.floor) / Math.max(1, qty * S.set.stop * PV), 1) + ' vidas até o piso' : ''}</p>
          <div class="big2"><button class="btn buy" id="buy">Comprar (B)</button><button class="btn sell" id="sell">Vender (S)</button></div>`}
      <div class="row small mute" style="justify-content:space-between"><span>Tentativas ${S.stats.attempts} · aprovações ${S.stats.passes}</span><span>Dias ${S.stats.days} · leitura do dia ${S.stats.guesses ? Math.round(S.stats.guessOk / S.stats.guesses * 100) + '%' : '—'}</span></div>
      ${(a.hist || []).length ? `<div><span class="small mute">Fechamentos da avaliação (linha) e piso (tracejado)</span><canvas id="evc" style="width:100%;height:90px;display:block" aria-label="Saldo de fechamento por dia e piso da avaliação"></canvas></div>` : ''}
      <div class="log" aria-live="polite">${(y.log || []).map(m => `<div>${esc(m)}</div>`).join('') || '<div class="mute">O registro das operações aparece aqui.</div>'}</div>
      <label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--ink);font-weight:500"><input type="checkbox" id="coach" style="width:auto;min-height:0;flex:none" ${S.set.coach ? 'checked' : ''}> Modo treinador: apontar setups do curso (só para aprender, não é sinal)</label>
      <label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--ink);font-weight:500"><input type="checkbox" id="tojr" style="width:auto;min-height:0;flex:none" ${S.set.toJournal ? 'checked' : ''}> Registrar trades no diário</label>
      <button class="btn ghost sm" id="reset">Reiniciar esta avaliação</button>`;
    const bind = (id, f) => { const b = $('#' + id, panel); if (b) b.onclick = f; };
    bind('cancel', cancelPend);
    const ot = $('#t-otype', panel); if (ot) ot.onchange = () => { S.set.otype = ot.value; save(); render(); };
    bind('buy', () => enter(1)); bind('sell', () => enter(-1)); bind('flat', flat); bind('be', be); bind('neweval', () => newEval());
    bind('reset', e => { const b = e.target; if (b.dataset.c) newEval(); else { b.dataset.c = 1; b.textContent = 'Clique de novo para confirmar (conta volta ao início)'; } });
    $('#preset', panel).onchange = e => newEval(e.target.value);
    $('#tojr', panel).onchange = e => { S.set.toJournal = e.target.checked; save(); };
    const ev = $('#evc', panel);
    if (ev) {
      const H = [{ b: a.start, f: a.start - a.dd }, ...a.hist], w = ev.clientWidth, h = ev.clientHeight, d = devicePixelRatio || 1; ev.width = w * d; ev.height = h * d;
      const c = ev.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0);
      const hi = Math.max(a.start + a.meta, ...H.map(x => x.b)), lo = Math.min(...H.map(x => x.f)) - a.dd * .1, X = i => 4 + (w - 8) * i / Math.max(1, H.length - 1), Yv = v => 4 + (h - 8) * (hi - v) / (hi - lo);
      c.strokeStyle = TP.css('--line'); c.setLineDash([2, 3]); c.beginPath(); c.moveTo(0, Yv(a.start + a.meta)); c.lineTo(w, Yv(a.start + a.meta)); c.stroke();
      c.strokeStyle = TP.css('--acc'); c.setLineDash([4, 3]); c.beginPath(); H.forEach((x, i) => i ? c.lineTo(X(i), Yv(x.f)) : c.moveTo(X(i), Yv(x.f))); c.stroke(); c.setLineDash([]);
      c.strokeStyle = TP.css('--ink'); c.lineWidth = 2; c.beginPath(); H.forEach((x, i) => i ? c.lineTo(X(i), Yv(x.b)) : c.moveTo(X(i), Yv(x.b))); c.stroke();
      c.fillStyle = TP.css('--mute'); c.font = '11px ' + TP.css('--b'); c.fillText('meta', 4, Yv(a.start + a.meta) + 12);
    }
    $('#coach', panel).onchange = e => { S.set.coach = e.target.checked; save(); render(); };
    [['t-risk', 'risk'], ['t-stop', 'stop'], ['t-rr', 'rr']].forEach(([id, k]) => { const i = $('#' + id, panel); if (i) i.onchange = () => { const v = TP.parseNum(i.value); if (v > 0) { S.set[k] = k === 'stop' ? snap(v) || TICK : v; save(); render(); } }; });
    $$('[data-g]', panel).forEach(b => b.onclick = () => { y.guess = b.dataset.g; log(`Sua leitura às 10:30: ${TYPES[y.guess]}`); save(); render(); });
    // fim do dia
    const de = $('#dayend', el);
    if (y.done) {
      const pnl = y.trades.reduce((s, t) => s + t.pnl, 0), rs = y.trades.reduce((s, t) => s + t.r, 0);
      de.innerHTML = `<div class="card"><h3 style="margin-top:0">Fim do pregão</h3>
        <p>O dia foi de <strong>${TYPES[y.real]}</strong>${y.guess ? ` — sua leitura às 10:30: ${TYPES[y.guess]} ${y.guess === y.real ? '<strong style="color:var(--ok)">(acertou, +15 XP)</strong>' : '<strong style="color:var(--bad)">(errou)</strong>'}` : ' — você não respondeu à leitura do dia'}.</p>
        <p>${y.trades.length} operação(ões) · ${TP.money(pnl)} · ${rs >= 0 ? '+' : ''}${TP.fmt(rs)}R${y.locked ? ' · dia travado pelo limite diário' : ''}${y.newsHit ? ' · violou a regra de notícia' : ''}</p>
        ${coach(y)}
        ${A().status === 'live' ? '<button class="btn acc" id="nextday">Próximo dia →</button>' : '<button class="btn acc" id="neweval2">Nova avaliação</button>'}</div>`;
      const nd = $('#nextday', de); if (nd) nd.onclick = nextDay; const ne = $('#neweval2', de); if (ne) ne.onclick = () => newEval();
    } else de.innerHTML = `<div class="row"><button class="btn ghost sm" id="eod">Avançar até o fim do dia</button></div>`;
    const eb = $('#eod', de); if (eb) eb.onclick = () => { stop(); let guard = 0; while (!Y().done && A().status === 'live' && guard++ < 100) { const y2 = Y(); if (y2.idx === 12 && !y2.guess) { advance(); break; } advance(); } };
    $('#step', el).disabled = y.done || a.status !== 'live';
    paint();
  };

  $('#step', el).onclick = advance;
  $('#mbuy', el).onclick = () => enter(1); $('#msell', el).onclick = () => enter(-1); $('#mflat', el).onclick = flat;
  $('#play', el).onclick = play;
  $('#speed', el).onchange = e => { S.set.speed = +e.target.value; save(); if (timer) { stop(); play(); } };
  [['o-vwap', 'vwap'], ['o-ema', 'ema'], ['o-lv', 'lv']].forEach(([id, k]) => $('#' + id, el).onchange = e => { S.set[k] = e.target.checked; save(); paint(); });
  const keys = e => {
    if (!document.body.contains(cv)) { removeEventListener('keydown', keys); stop(); return; }
    if (/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 'arrowright') { e.preventDefault(); advance(); } else if (k === 'p') play(); else if (k === 'b') enter(1); else if (k === 's') enter(-1); else if (k === 'z') flat();
  };
  addEventListener('keydown', keys);
  TP.cleanup = () => { stop(); removeEventListener('keydown', keys); };
  if (Y().idx === 1 && !(Y().log || []).length) processCandle(0);
  render();
} };
})();
