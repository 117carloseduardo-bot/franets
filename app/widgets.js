// Ferramentas interativas que aparecem dentro das aulas, e novos tipos de treino.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;
const box = (title, sub) => `<div class="card widget" style="margin:24px 0"><h3 style="margin-top:0">${title}</h3>${sub ? `<p class="small mute" style="margin-top:-4px">${sub}</p>` : ''}<div class="wbody"></div></div>`;

// ---------- 1.6 Livro de ofertas que você pode agredir ----------
function dom(el) {
  const mk = () => {
    const mid = 5000, asks = [], bids = [];
    for (let i = 1; i <= 8; i++) { asks.push({ p: mid + i * .25, q: 40 + Math.round(Math.random() * 120) }); bids.push({ p: mid - (i - 1) * .25, q: 40 + Math.round(Math.random() * 120) }); }
    return { asks, bids, last: mid, log: [], mine: 0 };
  };
  let S = mk();
  const refill = () => {
    while (S.asks.length < 8) { const p = (S.asks.at(-1)?.p ?? S.bids[0].p) + .25; S.asks.push({ p, q: 40 + Math.round(Math.random() * 120) }); }
    while (S.bids.length < 8) { const p = (S.bids.at(-1)?.p ?? S.asks[0].p) - .25; S.bids.push({ p, q: 40 + Math.round(Math.random() * 120) }); }
  };
  const market = (side, qty) => {
    const book = side > 0 ? S.asks : S.bids, best = book[0].p; let left = qty, cost = 0;
    while (left > 0 && book.length) { const lv = book[0], take = Math.min(left, lv.q); cost += take * lv.p; lv.q -= take; left -= take; S.last = lv.p; if (!lv.q) book.shift(); }
    // o outro lado se ajusta: o spread volta a ter 1 tick com novas ordens passivas
    if (side > 0) { while (S.bids[0].p < S.asks[0].p - .25) S.bids.unshift({ p: S.bids[0].p + .25, q: 10 + Math.round(Math.random() * 40) }); }
    else { while (S.asks[0].p > S.bids[0].p + .25) S.asks.unshift({ p: S.asks[0].p - .25, q: 10 + Math.round(Math.random() * 40) }); }
    refill();
    const avg = cost / qty, slip = (avg - best) * side;
    S.log.unshift(`${side > 0 ? 'Compra' : 'Venda'} a mercado de ${qty}: preço médio ${TP.fmt(avg)} · melhor preço era ${TP.fmt(best)} · slippage ${TP.fmt(slip)} pt (US$ ${TP.fmt(slip * 50 * qty)} no ES)`);
  };
  const draw = () => {
    const rows = [...S.asks.slice(0, 8).reverse().map(a => ({ ...a, s: 'a' })), ...S.bids.slice(0, 8).map(b => ({ ...b, s: 'b' }))];
    const mx = Math.max(...rows.map(r => r.q));
    el.innerHTML = `<div class="grid g2"><div><table class="data" style="font-variant-numeric:tabular-nums"><thead><tr><th>Venda (ask)</th><th style="text-align:center">Preço</th><th style="text-align:right">Compra (bid)</th></tr></thead><tbody>
      ${rows.map((r, i) => `<tr style="white-space:nowrap;${i === 7 ? 'border-bottom:2px solid var(--ink)' : ''}"><td>${r.s === 'a' ? `<span style="display:inline-block;height:12px;width:${Math.round(r.q / mx * 56)}px;background:var(--acc);vertical-align:middle"></span> ${r.q}` : ''}</td>
        <td style="text-align:center;font-weight:${r.p === S.last ? 800 : 400}">${TP.fmt(r.p)}${r.p === S.last ? ' ◀' : ''}</td>
        <td style="text-align:right">${r.s === 'b' ? `${r.q}${i === 8 && S.mine ? ` <span class="pill a">sua ${S.mine}</span>` : ''} <span style="display:inline-block;height:12px;width:${Math.round(r.q / mx * 56)}px;background:var(--ink);vertical-align:middle"></span>` : ''}</td></tr>`).join('')}
      </tbody></table></div>
      <div><p style="margin-top:0">Melhor bid <strong>${TP.fmt(S.bids[0].p)}</strong> · melhor ask <strong>${TP.fmt(S.asks[0].p)}</strong> · spread ${Math.round((S.asks[0].p - S.bids[0].p) / .25)} tick · último <strong>${TP.fmt(S.last)}</strong></p>
      <div class="grid" style="grid-template-columns:1fr 1fr;gap:8px">
        <button class="btn buy sm" data-m="1,10">Comprar 10 a mercado</button><button class="btn sell sm" data-m="-1,10">Vender 10 a mercado</button>
        <button class="btn buy sm" data-m="1,250">Comprar 250 a mercado</button><button class="btn sell sm" data-m="-1,250">Vender 250 a mercado</button>
      </div>
      <div class="row" style="margin-top:8px"><button class="btn ghost sm" id="dlim">Pôr compra limitada de 5 no bid</button><button class="btn ghost sm" id="dres">Recomeçar</button></div>
      <div class="log" style="margin-top:10px">${S.log.map(l => `<div>${esc(l)}</div>`).join('') || '<div class="mute">Agrida o livro e veja o preço andar: uma ordem grande consome vários níveis e sofre slippage.</div>'}</div></div></div>`;
    $$('[data-m]', el).forEach(b => b.onclick = () => { const [s, q] = b.dataset.m.split(',').map(Number); market(s, q); if (s < 0 && S.mine) { S.log.unshift('O preço desceu e consumiu a fila do bid: sua compra limitada foi executada.'); S.mine = 0; } draw(); });
    $('#dlim', el).onclick = () => { S.mine += 5; S.bids[0].q += 5; S.log.unshift(`Ordem limitada de compra de 5 em ${TP.fmt(S.bids[0].p)}: você entra no FIM da fila. Só executa se vendedores agredirem tudo o que está na sua frente.`); draw(); };
    $('#dres', el).onclick = () => { S = mk(); draw(); };
  };
  draw();
}

// ---------- 1.8 Monte um candle ----------
function candle(el) {
  let v = { o: 100, h: 105, l: 98, c: 104 };
  const draw = () => {
    const up = v.c >= v.o, body = Math.abs(v.c - v.o), us = v.h - Math.max(v.o, v.c), ls = Math.min(v.o, v.c) - v.l, rng = v.h - v.l || 1;
    const read = body / rng > .6 ? (up ? 'Compradores dominaram o período (corpo grande, pouca sombra).' : 'Vendedores dominaram o período (corpo grande, pouca sombra).')
      : ls / rng > .55 ? 'Sombra inferior longa: preços baixos foram rejeitados (compradores devolveram o preço).'
      : us / rng > .55 ? 'Sombra superior longa: preços altos foram rejeitados (vendedores devolveram o preço).'
      : body / rng < .15 ? 'Corpo pequeno: indecisão, equilíbrio entre compradores e vendedores (doji/pião).' : 'Candle equilibrado: sem domínio claro de nenhum lado.';
    const Y = p => 10 + (110 - p) / 20 * 220;
    el.innerHTML = `<div class="grid" style="grid-template-columns:minmax(0,160px) minmax(0,1fr);gap:20px;align-items:center">
      <svg viewBox="0 0 160 240" style="width:100%;max-width:160px" role="img" aria-label="Candle desenhado">
        <line x1="80" x2="80" y1="${Y(v.h)}" y2="${Y(v.l)}" stroke="${up ? 'var(--ink)' : 'var(--acc)'}" stroke-width="3"/>
        <rect x="55" width="50" y="${Y(Math.max(v.o, v.c))}" height="${Math.max(2, Y(Math.min(v.o, v.c)) - Y(Math.max(v.o, v.c)))}" fill="${up ? 'var(--bg)' : 'var(--acc)'}" stroke="${up ? 'var(--ink)' : 'var(--acc)'}" stroke-width="3"/>
        <text x="112" y="${Y(v.h) + 4}" font-size="12" fill="currentColor">máx</text><text x="112" y="${Y(v.l) + 4}" font-size="12" fill="currentColor">mín</text>
        <text x="4" y="${Y(v.o) + 4}" font-size="12" fill="currentColor">abre</text><text x="4" y="${Y(v.c) + 4}" font-size="12" fill="currentColor">fecha</text></svg>
      <div><div class="formgrid">${['o', 'h', 'l', 'c'].map(k => `<div><label for="cw-${k}">${{ o: 'Abertura', h: 'Máxima', l: 'Mínima', c: 'Fechamento' }[k]}: ${v[k]}</label><input type="range" id="cw-${k}" min="90" max="110" step="0.5" value="${v[k]}" style="padding:0;border:0;accent-color:var(--acc)"></div>`).join('')}</div>
      <p style="margin:12px 0 4px"><strong>Candle de ${up ? 'alta' : 'baixa'}</strong> · corpo ${TP.fmt(body, 1)} · sombra superior ${TP.fmt(us, 1)} · sombra inferior ${TP.fmt(ls, 1)}</p>
      <p style="margin:0">${read}</p>
      <div class="row" style="margin-top:10px">${[['Martelo', { o: 103, h: 104, l: 94, c: 104 }], ['Estrela cadente', { o: 97, h: 106, l: 96, c: 96.5 }], ['Doji', { o: 100, h: 104, l: 96, c: 100 }], ['Marubozu de alta', { o: 95, h: 105.5, l: 95, c: 105 }]].map(([n, x]) => `<button class="btn ghost sm" data-pre='${JSON.stringify(x)}'>${n}</button>`).join('')}</div></div></div>`;
    ['o', 'h', 'l', 'c'].forEach(k => $('#cw-' + k, el).oninput = e => {
      v[k] = +e.target.value; v.h = Math.max(v.h, v.o, v.c, v.l); v.l = Math.min(v.l, v.o, v.c, v.h);
      if (k === 'h') v.h = Math.max(+e.target.value, v.o, v.c); if (k === 'l') v.l = Math.min(+e.target.value, v.o, v.c);
      draw(); $('#cw-' + k, el).focus();
    });
    $$('[data-pre]', el).forEach(b => b.onclick = () => { v = JSON.parse(b.dataset.pre); draw(); });
  };
  draw();
}

// ---------- 2.1 Estrutura de mercado (zigue-zague com rótulos) ----------
const zig = () => {
  const kind = TP.pick(['alta', 'baixa', 'virada para baixo', 'virada para cima', 'lateral']);
  const pts = [100]; let p = 100;
  for (let i = 1; i < 9; i++) {
    const upLeg = i % 2 === 1, late = i >= 6;
    let mv = TP.rnd(6, 12);
    if (kind === 'alta') mv = upLeg ? TP.rnd(8, 13) : -TP.rnd(4, 7);
    else if (kind === 'baixa') mv = upLeg ? TP.rnd(4, 7) : -TP.rnd(8, 13);
    else if (kind === 'virada para baixo') mv = late ? (upLeg ? TP.rnd(3, 5) : -TP.rnd(10, 14)) : (upLeg ? TP.rnd(8, 12) : -TP.rnd(4, 6));
    else if (kind === 'virada para cima') mv = late ? (upLeg ? TP.rnd(10, 14) : -TP.rnd(3, 5)) : (upLeg ? TP.rnd(4, 6) : -TP.rnd(8, 12));
    else mv = upLeg ? 100 + TP.rnd(6, 9) - p : 100 - TP.rnd(-1, 1) - p;
    p += mv; pts.push(Math.round(p * 10) / 10);
  }
  const labels = pts.map((v, i) => { if (i < 2) return ''; const prev = pts[i - 2], isTop = pts[i] > pts[i - 1]; return isTop ? (v > prev ? 'HH' : 'LH') : (v > prev ? 'HL' : 'LL'); });
  const lt = labels.slice(-4).filter(Boolean);
  const ans = lt.every(x => x === 'HH' || x === 'HL') ? 0 : lt.every(x => x === 'LH' || x === 'LL') ? 1 : 2;
  return { pts, labels, ans };
};
function structure(el) {
  let z = zig(), show = false, picked = null;
  const opts = ['Tendência de alta (topos e fundos ascendentes)', 'Tendência de baixa (topos e fundos descendentes)', 'Sem tendência clara / em transição'];
  const draw = () => {
    const lo = Math.min(...z.pts) - 4, hi = Math.max(...z.pts) + 6, X = i => 20 + i * 70, Y = v => 10 + (hi - v) / (hi - lo) * 200;
    el.innerHTML = `<svg viewBox="0 0 600 230" style="width:100%;max-height:260px" role="img" aria-label="Sequência de topos e fundos">
      <polyline fill="none" stroke="var(--ink)" stroke-width="3" points="${z.pts.map((v, i) => X(i) + ',' + Y(v)).join(' ')}"/>
      ${z.pts.map((v, i) => `<circle cx="${X(i)}" cy="${Y(v)}" r="5" fill="${show && z.labels[i] && z.labels[i][0] === 'L' ? 'var(--acc)' : 'var(--ink)'}"/>
        ${show && z.labels[i] ? `<text x="${X(i)}" y="${z.pts[i] > z.pts[i - 1] ? Y(v) - 10 : Y(v) + 20}" text-anchor="middle" font-size="15" font-weight="700" fill="${z.labels[i][0] === 'L' ? 'var(--acc)' : 'var(--ink)'}">${z.labels[i]}</text>` : ''}`).join('')}</svg>
      <p style="margin:6px 0"><strong>Olhando os últimos topos e fundos, qual é a estrutura?</strong></p>
      ${opts.map((o, i) => `<button class="opt ${picked != null ? (i === z.ans ? 'right' : i === picked ? 'wrong' : '') : ''}" data-i="${i}" ${picked != null ? 'disabled' : ''}>${o}</button>`).join('')}
      ${picked != null ? `<div class="fb ${picked === z.ans ? 'ok' : 'no'}">${picked === z.ans ? 'Correto.' : 'Não.'} Veja os rótulos: HH = topo mais alto, HL = fundo mais alto, LH = topo mais baixo, LL = fundo mais baixo.</div>` : ''}
      <div class="row" style="margin-top:10px"><button class="btn sm" id="zn">Novo exemplo</button><button class="btn ghost sm" id="zs">${show ? 'Esconder' : 'Mostrar'} rótulos</button></div>`;
    $$('[data-i]', el).forEach(b => b.onclick = () => { picked = +b.dataset.i; show = true; if (picked === z.ans) TP.addXP(3); draw(); });
    $('#zn', el).onclick = () => { z = zig(); show = false; picked = null; draw(); };
    $('#zs', el).onclick = () => { show = !show; draw(); };
  };
  draw();
}

// ---------- 3.2 Perfil de volume de um dia gerado ----------
function profile(el) {
  let seed = (Math.random() * 2 ** 31) | 0, guess = null;
  const draw = () => {
    const D = TP.genPair(seed), t = D.today, vol = {};
    t.forEach(c => { const lo = Math.floor(c.l), hi = Math.floor(c.h), n = hi - lo + 1; for (let p = lo; p <= hi; p++) vol[p] = (vol[p] || 0) + c.v / n; });
    const ps = Object.keys(vol).map(Number).sort((a, b) => a - b), tot = ps.reduce((a, p) => a + vol[p], 0);
    const poc = ps.reduce((a, p) => vol[p] > vol[a] ? p : a, ps[0]);
    let lo = ps.indexOf(poc), hi = lo, acc = vol[poc];
    while (acc < tot * .7) { const up = hi + 1 < ps.length ? vol[ps[hi + 1]] : -1, dn = lo - 1 >= 0 ? vol[ps[lo - 1]] : -1; if (up >= dn) acc += vol[ps[++hi]]; else acc += vol[ps[--lo]]; }
    const vah = ps[hi], val = ps[lo], mx = vol[poc], real = TP.realizedType(D);
    const top = ps.length - 1 - ps.indexOf(poc), pos = (poc - ps[0]) / ((ps.at(-1) - ps[0]) || 1);
    const shape = real !== 'rot' && (vah - val) / ((ps.at(-1) - ps[0]) || 1) < .45 ? 'fino e alongado (tendência)' : pos > .62 ? 'P (volume concentrado em cima)' : pos < .38 ? 'b (volume concentrado embaixo)' : 'D (sino, equilíbrio)';
    const B = Math.max(1, Math.ceil((ps.at(-1) - ps[0] + 1) / 32)), bk = [];
    for (let s0 = ps[0]; s0 <= ps.at(-1); s0 += B) { let v = 0; for (let q = s0; q < s0 + B; q++) v += vol[q] || 0; const has = x => x >= s0 && x < s0 + B; bk.push({ s0, v, poc: has(poc), vah: has(vah), val: has(val), va: s0 + B - 1 >= val && s0 <= vah }); }
    const bmx = Math.max(...bk.map(x => x.v));
    el.innerHTML = `<div class="grid g2"><div style="font-variant-numeric:tabular-nums;font-size:12.5px;line-height:1.15">${bk.reverse().map(x => `<div style="display:grid;grid-template-columns:64px minmax(0,1fr) 46px;gap:6px;align-items:center">
        <span class="mute">${TP.fmt0(x.s0)}</span><span style="display:block;height:10px;width:${x.v / bmx * 100}%;background:${x.poc ? 'var(--acc)' : x.va ? 'var(--ink)' : 'var(--line)'}"></span>
        <strong style="font-size:11px">${guess != null ? [x.poc && 'POC', x.vah && 'VAH', x.val && 'VAL'].filter(Boolean).join(' ') : ''}</strong></div>`).join('')}</div>
      <div>${guess == null ? `<p style="margin-top:0"><strong>Antes de ver os rótulos: qual o formato deste perfil?</strong></p>
          ${['D (sino, equilíbrio)', 'P (volume concentrado em cima)', 'b (volume concentrado embaixo)', 'fino e alongado (tendência)'].map(o => `<button class="opt" data-o="${esc(o)}">${o}</button>`).join('')}`
        : `<div class="fb ${guess === shape ? 'ok' : 'no'}" style="margin-top:0">${guess === shape ? 'Correto' : 'Formato pela regra do app: ' + shape}. Dia de <strong>${TP.DAYTYPES[real]}</strong>.</div>
          <p><strong>POC</strong> ${TP.fmt0(poc)} · <strong>VAH</strong> ${TP.fmt0(vah)} · <strong>VAL</strong> ${TP.fmt0(val)} · área de valor de ${TP.fmt0(vah - val)} pts em um dia de ${TP.fmt0(ps.at(-1) - ps[0])} pts.</p>
          <p class="small">Em vermelhão, o POC; em preto, a área de valor (70% do volume). Amanhã, abrir dentro dessa faixa sugere equilíbrio; abrir fora e ser aceito sugere desequilíbrio (aula 3.2).</p>`}
        <button class="btn sm" id="pnew" style="margin-top:8px">Outro dia</button></div></div>`;
    $$('[data-o]', el).forEach(b => b.onclick = () => { guess = b.dataset.o; if (guess === shape) TP.addXP(3); draw(); });
    $('#pnew', el).onclick = () => { seed = (Math.random() * 2 ** 31) | 0; guess = null; draw(); };
  };
  draw();
}

// ---------- 3.1 Footprint: absorção ou rompimento verdadeiro? ----------
function footprint(el) {
  let sc, picked;
  const gen = () => {
    const kind = TP.pick(['abs', 'brk', 'exh']), base = TP.ri(5030, 5060), lvl = base + 4; // nível-chave
    const candles = [0, 1, 2].map(ci => {
      const rows = [];
      const lo = base + ci * 1.5, hi = ci < 2 || kind === 'brk' ? lo + 3 + (kind === 'brk' && ci === 2 ? 2.5 : 0) : lvl + .25;
      for (let p = hi; p >= lo; p -= .25) {
        let bid = TP.ri(20, 120), ask = TP.ri(20, 120);
        if (ci === 2 && kind === 'abs' && p >= lvl - .25) { ask = TP.ri(700, 1100); bid = TP.ri(500, 900); }
        if (ci === 2 && kind === 'brk') { ask = Math.round(bid * TP.rnd(3, 4.5)); }
        if (ci === 2 && kind === 'exh' && p >= hi - .5) { ask = TP.ri(2, 9); bid = TP.ri(10, 30); }
        rows.push({ p, bid, ask });
      }
      const close = ci === 2 ? (kind === 'brk' ? hi - .25 : kind === 'abs' ? lvl - 1.75 : hi - 1.25) : hi - .5;
      return { rows, close };
    });
    return { kind, lvl, candles };
  };
  const draw = () => {
    const O = ['Absorção: compradores agridem muito, mas um vendedor passivo segura o preço', 'Rompimento com iniciativa: desequilíbrios compradores empilhados e fechamento na máxima', 'Exaustão: a agressão some nos últimos preços do movimento'];
    const A = { abs: 0, brk: 1, exh: 2 }[sc.kind];
    el.innerHTML = `<p class="small" style="margin-top:0">Três candles de 1 minuto chegando ao nível ${TP.fmt(sc.lvl)} (máxima de ontem). Em cada preço: <strong>volume agredido na venda (bid) × na compra (ask)</strong>.</p>
      <div class="grid g3" style="font-variant-numeric:tabular-nums;font-size:13px">${sc.candles.map((c, ci) => `<div class="card" style="background:var(--bg);padding:8px"><strong>Candle ${ci + 1}</strong>${c.rows.map(r => `<div style="display:grid;grid-template-columns:62px 1fr 1fr;gap:4px;padding:1px 0;${Math.abs(r.p - sc.lvl) < .01 ? 'border-top:2px dashed var(--acc)' : ''}"><span class="mute">${TP.fmt(r.p)}</span><span style="text-align:right">${r.bid}</span><span style="font-weight:${r.ask > r.bid * 3 ? 800 : 400};color:${r.ask > r.bid * 3 ? 'var(--ok)' : 'inherit'}">× ${r.ask}</span></div>`).join('')}<div class="small mute">fechou em ${TP.fmt(c.close)}</div></div>`).join('')}</div>
      <p><strong>O que está acontecendo no candle 3?</strong></p>
      ${O.map((o, i) => `<button class="opt ${picked != null ? (i === A ? 'right' : i === picked ? 'wrong' : '') : ''}" data-i="${i}" ${picked != null ? 'disabled' : ''}>${o}</button>`).join('')}
      ${picked != null ? `<div class="fb ${picked === A ? 'ok' : 'no'}">${['Muito volume dos dois lados no nível, o preço não passa e fecha longe da máxima: alguém grande vendendo passivamente. Ideia: venda na perda da mínima, stop acima do nível.', 'Agressão compradora 3× maior que a vendedora em vários preços seguidos e fechamento na máxima: iniciativa real. Não venda contra isso.', 'Pouquíssimo volume nos preços mais altos: não há mais quem empurre. Movimento perdendo força; espere confirmação antes de operar contra.'][A]}</div>` : ''}
      <button class="btn sm" id="fnew" style="margin-top:8px">Outro exemplo</button>`;
    $$('[data-i]', el).forEach(b => b.onclick = () => { picked = +b.dataset.i; if (picked === A) TP.addXP(3); draw(); });
    $('#fnew', el).onclick = () => { sc = gen(); picked = null; draw(); };
  };
  sc = gen(); picked = null; draw();
}

// ---------- 3.4 Corrida da avaliação: políticas de risco ----------
function race(el) {
  const s = TP.store.get('w-race', { wr: 45, rr: 2, base: 200 });
  const POL = [
    ['Fixo', 'Mesmo risco-base em todo trade.'],
    ['Modos (aula 3.4)', 'Defesa com 40% do DD perdido, sobrevivência com 70%, fechamento perto da meta.'],
    ['Martingale', 'Dobra o risco após cada perda e volta ao base após um ganho.'],
    ['Tudo ou nada', 'Risco de metade do espaço até o piso, sempre.']
  ];
  const sim = (o, pol) => {
    let bal = 0, peak = 0, floor = -o.dd, trades = 0, risk = o.base;
    for (let day = 1; day <= 60; day++) {
      let dres = 0;
      for (let k = 0; k < 3; k++) {
        const room = bal - floor;
        if (pol === 0) risk = o.base;
        else if (pol === 1) {
          const lost = (o.dd - room) / o.dd, left = o.meta - bal;
          risk = lost >= .7 ? o.base * .3 : lost >= .4 ? o.base * .5 : o.base;
          if (left < 2 * o.base) risk = Math.min(risk, Math.max(left / o.rr, 25));
        } else if (pol === 3) risk = room / 2;
        risk = Math.min(risk, room);
        if (dres - risk < -o.daily) break;
        const win = Math.random() < o.wr, r = win ? risk * o.rr : -risk;
        bal += r; dres += r; trades++;
        if (pol === 2) risk = win ? o.base : risk * 2;
        if (bal <= floor + 1e-9) return { st: 0, trades };
        if (bal >= o.meta) return { st: 1, trades };
      }
      if (bal > peak) { peak = bal; floor = Math.max(floor, Math.min(peak - o.dd, 0)); }
    }
    return { st: 2, trades };
  };
  el.innerHTML = `<p class="small" style="margin-top:0">Conta de 50 mil com meta de 3.000, drawdown trailing EOD de 2.000 (trava no saldo inicial), limite diário de 1.000, até 3 trades por dia e 60 dias. A estratégia é a mesma nas quatro colunas; muda só a forma de dimensionar.</p>
    <div class="formgrid"><div><label for="rw">Taxa de acerto (%)</label><input id="rw" inputmode="decimal" value="${s.wr}"></div><div><label for="rr">Payoff</label><input id="rr" inputmode="decimal" value="${s.rr}"></div><div><label for="rb">Risco-base (US$)</label><input id="rb" inputmode="decimal" value="${s.base}"></div></div>
    <div class="row" style="margin:12px 0"><button class="btn acc" id="rgo">Correr 5.000 avaliações por política</button><button class="btn ghost sm" id="rz">Sem vantagem (WR 33%, payoff 2)</button></div>
    <div id="rout"></div>`;
  const run = () => {
    const o = { wr: TP.parseNum($('#rw', el).value) / 100, rr: TP.parseNum($('#rr', el).value), base: TP.parseNum($('#rb', el).value), meta: 3000, dd: 2000, daily: 1000 };
    if ([o.wr, o.rr, o.base].some(x => !(x > 0)) || o.wr >= 1) { $('#rout', el).innerHTML = '<div class="fb no">Preencha valores positivos (taxa de acerto abaixo de 100%).</div>'; return; }
    TP.store.set('w-race', { wr: o.wr * 100, rr: o.rr, base: o.base });
    const N = 5000, res = POL.map((_, p) => { const c = [0, 0, 0], t = []; for (let i = 0; i < N; i++) { const x = sim(o, p); c[x.st]++; if (x.st === 1) t.push(x.trades); } t.sort((a, b) => a - b); return { c, mt: t.length ? t[t.length >> 1] : NaN }; });
    const best = Math.max(...res.map(r => r.c[1])), e = o.wr * o.rr - (1 - o.wr);
    $('#rout', el).innerHTML = `<p class="small">Expectativa da estratégia: <strong>${e >= 0 ? '+' : ''}${TP.fmt(e)}R</strong> por trade.</p>
      <div class="grid g2">${res.map((r, p) => `<div class="card" style="background:var(--bg)${r.c[1] === best ? ';outline:2px solid var(--acc)' : ''}"><strong>${POL[p][0]}</strong><p class="small mute" style="margin:2px 0 8px">${POL[p][1]}</p>
        <div class="kpi"><b style="font-size:28px">${TP.pct(r.c[1] / N, 1)}</b> <span class="small">aprovadas</span></div>
        <div class="small">Reprovadas ${TP.pct(r.c[0] / N, 1)} · sem resultado ${TP.pct(r.c[2] / N, 1)}${isNaN(r.mt) ? '' : ` · mediana de ${r.mt} trades até a meta`}</div></div>`).join('')}</div>
      <p class="small mute">${e <= 0 ? 'Sem vantagem, nenhuma política salva: as que parecem melhores só jogam a moeda com mais força. Primeiro construa a vantagem.' : 'Repare que o martingale e o tudo ou nada aprovam rápido quando dão certo, mas quebram com muito mais frequência. O dimensionamento por modos troca um pouco de velocidade por sobrevivência.'}</p>`;
    TP.addXP(2);
  };
  $('#rgo', el).onclick = run;
  $('#rz', el).onclick = () => { $('#rw', el).value = 33; $('#rr', el).value = 2; run(); };
}

// ---------- 3.8 Kelly e frações ----------
function kelly(el) {
  el.innerHTML = `<div class="formgrid"><div><label for="kw">Taxa de acerto (%)</label><input id="kw" inputmode="decimal" value="45"></div><div><label for="kp">Payoff</label><input id="kp" inputmode="decimal" value="2"></div><div><label for="kd">Drawdown da conta (US$)</label><input id="kd" inputmode="decimal" value="2000"></div><div><label for="kn">Trades na amostra</label><input id="kn" inputmode="decimal" value="100"></div></div><div id="kout" style="margin-top:12px"></div>`;
  const upd = () => {
    const w = TP.parseNum($('#kw', el).value) / 100, p = TP.parseNum($('#kp', el).value), d = TP.parseNum($('#kd', el).value), n = TP.parseNum($('#kn', el).value);
    if (!(w > 0 && w < 1 && p > 0 && d > 0 && n > 1)) { $('#kout', el).innerHTML = '<div class="fb no">Preencha valores válidos.</div>'; return; }
    const f = w - (1 - w) / p, se = Math.sqrt(w * (1 - w) / n), wl = Math.max(0.01, w - 1.96 * se), fl = wl - (1 - wl) / p;
    if (f <= 0) { $('#kout', el).innerHTML = `<div class="fb no">Kelly = ${TP.pct(f, 1)}: sem vantagem, a fração ótima é <strong>não operar</strong>.</div>`; return; }
    const rows = [[1, 'Kelly integral'], [.5, '1/2 Kelly'], [.25, '1/4 Kelly'], [.125, '1/8 Kelly']];
    $('#kout', el).innerHTML = `<div class="bars">${rows.map(([m, l]) => `<div class="r"><span>${l}</span><div class="t"><span class="${m === 1 ? 'a' : ''}" style="width:${Math.min(100, f * m * 400)}%"></span></div><span style="white-space:nowrap">US$ ${TP.fmt0(d * f * m)}</span></div>`).join('')}</div>
      <p class="small">Kelly integral: <strong>${TP.pct(f, 1)}</strong> do drawdown. Com ${n | 0} trades, a taxa de acerto verdadeira pode estar perto de ${TP.pct(wl, 0)} (limite inferior de 95%); nesse caso o Kelly seria ${fl > 0 ? TP.pct(fl, 1) : '<strong>zero ou negativo</strong>'}. ${fl <= 0 ? 'Sua vantagem ainda não está provada estatisticamente.' : 'É por isso que se usa uma fração.'}</p>
      <p class="small mute">A faixa recomendada no curso é de 5% a 12% do drawdown: ${TP.money(d * .05)} a ${TP.money(d * .12)} por trade.</p>`;
  };
  $$('input', el).forEach(i => i.oninput = upd); upd();
}

// ---------- 3.6 Verificador de consistência ----------
function consist(el) {
  const s = TP.store.get('w-cons', { days: '450, -200, 1800, 300, 650', pct: 40, meta: 3000 });
  el.innerHTML = `<div class="formgrid"><div style="grid-column:1/-1"><label for="cd">Resultado de cada dia (separe por vírgula ou espaço)</label><input id="cd" value="${esc(s.days)}"></div><div><label for="cp">Regra (% máximo de um dia)</label><input id="cp" inputmode="decimal" value="${s.pct}"></div><div><label for="cm">Meta de lucro</label><input id="cm" inputmode="decimal" value="${s.meta}"></div></div><div id="cout" style="margin-top:12px"></div>`;
  const upd = () => {
    const raw = $('#cd', el).value, pct = TP.parseNum($('#cp', el).value) / 100, meta = TP.parseNum($('#cm', el).value);
    const days = raw.replace(/,(?=\s|-|$)/g, ' ').split(/[\s;]+/).filter(Boolean).map(TP.parseNum).filter(x => !isNaN(x));
    TP.store.set('w-cons', { days: raw, pct: pct * 100, meta });
    if (!days.length || !(pct > 0 && pct < 1) || !(meta > 0)) { $('#cout', el).innerHTML = '<div class="fb no">Informe ao menos um dia, uma regra entre 1% e 99% e a meta.</div>'; return; }
    const tot = days.reduce((a, b) => a + b, 0), best = Math.max(...days), need = Math.max(meta, best > 0 ? best / pct : 0), ok = tot >= need, cap = need * pct;
    const mx = Math.max(...days.map(Math.abs), 1);
    $('#cout', el).innerHTML = `<div style="display:flex;align-items:flex-end;gap:4px;height:110px;border-bottom:1px solid var(--line);margin-bottom:8px">${days.map(d => `<div title="${TP.fmt0(d)}" style="flex:1;max-width:40px;height:${Math.abs(d) / mx * 100}%;background:${d === best && d > 0 ? 'var(--acc)' : d < 0 ? 'var(--line)' : 'var(--ink)'};${d < 0 ? 'opacity:.6' : ''}"></div>`).join('')}</div>
      <p>Lucro total: <strong>US$ ${TP.fmt0(tot)}</strong> · maior dia: <strong>US$ ${TP.fmt0(best)}</strong> (${tot > 0 ? TP.pct(best / tot, 0) : '—'} do total).</p>
      <div class="fb ${ok ? 'ok' : 'no'}">${ok ? `Aprovado nas duas regras: meta batida e nenhum dia acima de ${TP.pct(pct, 0)}.` : `Lucro mínimo exigido: <strong>US$ ${TP.fmt0(need)}</strong>${need > meta ? ` (o maior dia ÷ ${TP.pct(pct, 0)} passou da meta de ${TP.fmt0(meta)})` : ''}. Faltam <strong>US$ ${TP.fmt0(need - tot)}</strong>, sem fazer nenhum dia acima de US$ ${TP.fmt0(best)}; se fizer, a exigência sobe.`}</div>
      <p class="small mute">Stop de ganho diário sugerido para esta meta: até US$ ${TP.fmt0(meta * pct * .9)} (90% do limite de um dia sobre a meta). Em vermelhão, o maior dia.</p>`;
  };
  $$('input', el).forEach(i => i.oninput = upd); upd();
}

// ---------- 2.5 Adivinhe o tipo de dia pela primeira hora ----------
function daytype(el) {
  let D, real, show = 12, guess = null;
  const sc = TP.store.get('w-daytype', { n: 0, ok: 0 });
  el.innerHTML = `<p class="small" style="margin-top:0">Você vê só a primeira hora (12 candles de 5 min) de um dia do pregão simulado, com a VWAP (linha tracejada), a faixa da primeira meia hora (<em>opening range</em>, sombreada) e a máxima e a mínima de ontem. Use o checklist da aula e decida.</p>
    <div class="chartbox" style="height:300px"><canvas id="dtc" style="height:100%" aria-label="Gráfico de candles do dia simulado"></canvas></div>
    <div id="dtq" style="margin-top:12px"></div>`;
  const paint = TP.canvas($('#dtc', el), (c, w, h) => {
    if (!D) return;
    const t = D.today.slice(0, show), padR = 64, pw = w - padR - 8, cw = pw / (show === 12 ? 22 : 78);
    let hi = Math.max(...t.map(x => x.h)), lo = Math.min(...t.map(x => x.l));
    const near = v => v < hi + (hi - lo) * 1.5 && v > lo - (hi - lo) * 1.5;
    [D.pdh, D.pdl].forEach(v => { if (near(v)) { hi = Math.max(hi, v); lo = Math.min(lo, v); } });
    const m = (hi - lo) * .08 || 1; hi += m; lo -= m;
    const Y = v => 8 + (hi - v) / (hi - lo) * (h - 24), X = i => 8 + i * cw + cw / 2;
    const ink = TP.css('--ink'), mute = TP.css('--mute'), acc = TP.css('--acc'), line = TP.css('--line');
    const or = D.today.slice(0, 6), orH = Math.max(...or.map(x => x.h)), orL = Math.min(...or.map(x => x.l));
    c.fillStyle = line; c.globalAlpha = .5; c.fillRect(8, Y(orH), pw, Y(orL) - Y(orH)); c.globalAlpha = 1;
    c.setLineDash([2, 3]); c.strokeStyle = mute; c.fillStyle = mute; c.textAlign = 'left';
    [['Máx. ontem', D.pdh], ['Mín. ontem', D.pdl]].forEach(([n, v]) => {
      if (v > hi || v < lo) { c.fillText((v > hi ? '↑ ' : '↓ ') + n + ' ' + TP.fmt(v), w - padR - 110, v > hi ? 14 : h - 8); return; }
      c.beginPath(); c.moveTo(8, Y(v)); c.lineTo(8 + pw, Y(v)); c.stroke(); c.fillText(n, 8 + pw + 4, Y(v) + 4);
    });
    let pv = 0, vv = 0; c.strokeStyle = acc; c.lineWidth = 1.5; c.setLineDash([5, 3]); c.beginPath();
    t.forEach((x, i) => { pv += (x.h + x.l + x.c) / 3 * x.v; vv += x.v; const y = Y(pv / vv); i ? c.lineTo(X(i), y) : c.moveTo(X(i), y); }); c.stroke();
    c.setLineDash([]); c.lineWidth = 1;
    t.forEach((x, i) => {
      const up = x.c >= x.o; c.strokeStyle = ink; c.fillStyle = up ? TP.css('--bg') : ink;
      c.beginPath(); c.moveTo(X(i), Y(x.h)); c.lineTo(X(i), Y(x.l)); c.stroke();
      const bw = Math.max(1, cw * .7), y1 = Y(Math.max(x.o, x.c)), bh = Math.max(1, Y(Math.min(x.o, x.c)) - y1);
      c.fillRect(X(i) - bw / 2, y1, bw, bh); c.strokeRect(X(i) - bw / 2, y1, bw, bh);
    });
    if (show === 12) { c.strokeStyle = mute; c.beginPath(); c.moveTo(X(11) + cw / 2 + 2, 8); c.lineTo(X(11) + cw / 2 + 2, h - 16); c.stroke(); }
    c.fillStyle = mute; c.textAlign = 'left'; c.fillText('9:30', 8, h - 2); c.textAlign = 'right'; c.fillText(show === 12 ? '' : '16:00', 8 + pw, h - 2);
  });
  const clues = () => {
    const t = D.today, f = t.slice(0, 12), o = t[0].o, last = f[11].c, inside = o <= D.pdh && o >= D.pdl;
    let pv = 0, vv = 0, cross = 0, prev = null; f.forEach(x => { pv += (x.h + x.l + x.c) / 3 * x.v; vv += x.v; const s = x.c > pv / vv; if (prev != null && s !== prev) cross++; prev = s; });
    const or = t.slice(0, 6), orH = Math.max(...or.map(x => x.h)), orL = Math.min(...or.map(x => x.l));
    return [`Abertura ${inside ? 'dentro' : 'fora'} da faixa de ontem${inside ? '' : ` (${o > D.pdh ? 'acima da máxima' : 'abaixo da mínima'})`}.`,
      `Às 10:30 o preço está ${last > orH ? 'acima' : last < orL ? 'abaixo' : 'dentro'} do opening range.`,
      `O preço cruzou a VWAP ${cross} ${cross === 1 ? 'vez' : 'vezes'} na primeira hora.`];
  };
  const q = () => {
    const opts = ['up', 'down', 'rot'];
    $('#dtq', el).innerHTML = guess == null
      ? `<p><strong>Que tipo de dia vai ser?</strong></p><div class="row">${opts.map(k => `<button class="btn ghost" data-k="${k}">${TP.DAYTYPES[k]}</button>`).join('')}</div><p class="small mute">Placar: ${sc.ok}/${sc.n}${sc.n ? ` (${TP.pct(sc.ok / sc.n, 0)})` : ''}</p>`
      : `<div class="fb ${guess === real ? 'ok' : 'no'}">${guess === real ? 'Acertou' : 'Não foi dessa vez'}: o dia terminou como <strong>${TP.DAYTYPES[real]}</strong>.</div>
        <ul class="small">${clues().map(x => `<li>${x}</li>`).join('')}</ul>
        <p class="small mute">Pistas não são certezas: mesmo traders experientes erram o tipo de dia com frequência. O que importa é reconhecer cedo quando errou e mudar de estratégia. Placar: ${sc.ok}/${sc.n} (${TP.pct(sc.ok / sc.n, 0)}).</p>
        <button class="btn sm" id="dtn">Outro dia</button>`;
    $$('[data-k]', el).forEach(b => b.onclick = () => { guess = b.dataset.k; sc.n++; if (guess === real) { sc.ok++; TP.addXP(3); } TP.store.set('w-daytype', sc); show = 78; paint(); q(); });
    const n = $('#dtn', el); if (n) n.onclick = next;
  };
  const next = () => { D = TP.genPair((Math.random() * 2 ** 31) | 0); real = TP.realizedType(D); show = 12; guess = null; paint(); q(); };
  next();
}

// ---------- 3.3 Pode operar agora? ----------
function news(el) {
  const EV = [['CPI', '08:30'], ['Payroll (NFP)', '08:30'], ['PCE', '08:30'], ['Seguro-desemprego', '08:30'], ['ISM industrial', '10:00'], ['FOMC (decisão)', '14:00'], ['Coletiva do FOMC', '14:30']];
  const toM = s => +s.slice(0, 2) * 60 + +s.slice(3), toS = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  let sc = { n: 0, ok: 0 }, cur;
  const gen = () => {
    const e = TP.pick(EV), win = TP.pick([2, 3, 5]), off = TP.pick([-12, -7, -5, -4, -3, -2, -1, 1, 2, 3, 4, 6, 10, 15]), act = TP.pick(['abrir', 'manter', 'fechar']);
    const now = toM(e[1]) + off, inWin = Math.abs(off) <= win, rule = TP.pick(['tudo', 'tudo', 'lucro']);
    // regra "tudo": proibido abrir, manter ou fechar dentro da janela; "lucro": pode operar, mas o lucro feito na janela é anulado
    return { e, win, off, act, now, inWin, rule };
  };
  const draw = (pick) => {
    const c = cur, txt = { abrir: 'abrir uma posição nova', manter: 'continuar com a posição aberta', fechar: 'fechar a posição que já está aberta' }[c.act];
    el.innerHTML = `<p style="margin-top:0">Hoje tem <strong>${c.e[0]}</strong> às <strong>${c.e[1]} ET</strong>. A regra da sua mesa proíbe ${c.rule === 'tudo' ? 'qualquer operação (abrir, manter ou fechar)' : 'lucrar com trades feitos'} de <strong>${c.win} minutos antes até ${c.win} minutos depois</strong> da divulgação.</p>
      <p>São <strong>${toS(c.now)}</strong> e você quer <strong>${txt}</strong>.${c.act !== 'abrir' ? ' (A posição foi aberta às ' + toS(c.now - 6) + '.)' : ''}</p>
      ${pick == null ? `<div class="row"><button class="btn ghost" data-a="1">Pela regra da mesa, pode</button><button class="btn ghost" data-a="0">Pela regra da mesa, não pode</button></div>` : (() => {
        const right = c.rule === 'lucro' ? true : !c.inWin;
        const good = (pick === 1) === right;
        const extra = c.act === 'manter' && !c.inWin && c.off < 0 ? ` Mas atenção: em ${-c.off} min começa a janela; se a posição continuar aberta, vira violação. Saia antes.` : '';
        const prud = c.inWin && c.rule === 'tudo' ? '' : c.act === 'abrir' && Math.abs(c.off) <= 5 ? ' Pela prática do curso (zerado de 2 a 5 minutos antes e esperar de 5 a 15 depois), mesmo que a regra permita, o melhor é não abrir agora.' : c.act === 'abrir' && c.off > 0 && c.off < 15 ? ' Pela prática do curso, espere de 5 a 15 minutos depois da divulgação para o mercado digerir.' : '';
        return `<div class="fb ${good ? 'ok' : 'no'}">${good ? 'Certo.' : 'Errado.'} ${c.rule === 'lucro' ? 'Essa mesa não proíbe a operação em si, mas anula o lucro de trades feitos na janela. Você pode, mas não adianta lucrar ali.' : c.inWin ? `${toS(c.now)} está dentro da janela (${toS(toM(c.e[1]) - c.win)} a ${toS(toM(c.e[1]) + c.win)}). Qualquer ação agora é violação.` : `${toS(c.now)} está fora da janela (${toS(toM(c.e[1]) - c.win)} a ${toS(toM(c.e[1]) + c.win)}).`}${extra}${prud}</div><button class="btn sm" id="nn">Próxima situação</button>`;
      })()}
      <p class="small mute">Placar: ${sc.ok}/${sc.n}. Situações hipotéticas; leia sempre a regra exata da sua mesa.</p>`;
    $$('[data-a]', el).forEach(b => b.onclick = () => { const p = +b.dataset.a, right = cur.rule === 'lucro' ? true : !cur.inWin; sc.n++; if ((p === 1) === right) { sc.ok++; TP.addXP(2); } draw(p); });
    const n = $('#nn', el); if (n) n.onclick = () => { cur = gen(); draw(); };
  };
  cur = gen(); draw();
}

// ---------- 3.7 Seis meses de conta financiada ----------
function funded(el) {
  const s = TP.store.get('w-fund', { wr: 45, rr: 2, risk: 200, cushion: 2000, split: 90 });
  el.innerHTML = `<p class="small" style="margin-top:0">Conta financiada de 50 mil, drawdown trailing EOD de 2.000 que trava no saldo inicial, até 3 trades por dia, 20 pregões por mês. No fim de cada mês você saca tudo o que passar do saldo mínimo exigido (50.000 + colchão). Se tocar o piso, a conta acaba.</p>
    <div class="formgrid"><div><label for="fw">Taxa de acerto (%)</label><input id="fw" inputmode="decimal" value="${s.wr}"></div><div><label for="fr">Payoff</label><input id="fr" inputmode="decimal" value="${s.rr}"></div><div><label for="fk">Risco por trade</label><input id="fk" inputmode="decimal" value="${s.risk}"></div><div><label for="fc">Colchão exigido para sacar</label><input id="fc" inputmode="decimal" value="${s.cushion}"></div><div><label for="fs">Sua parte do lucro (%)</label><input id="fs" inputmode="decimal" value="${s.split}"></div></div>
    <button class="btn acc" id="fgo" style="margin:12px 0">Simular 4.000 trajetórias de 6 meses</button><div id="fout"></div>`;
  const sim = (o, risk) => {
    let bal = 0, peak = 0, floor = -2000, paid = 0, lost = false, firstPay = 0;
    for (let mth = 1; mth <= 6 && !lost; mth++) {
      for (let d = 0; d < 20 && !lost; d++) {
        let dres = 0;
        for (let k = 0; k < 3; k++) { if (dres - risk < -1000) break; const r = Math.random() < o.wr ? risk * o.rr : -risk; bal += r; dres += r; if (bal <= floor) { lost = true; break; } }
        if (bal > peak) { peak = bal; floor = Math.max(floor, Math.min(peak - 2000, 0)); }
      }
      if (!lost) { const w = bal - o.cushion; if (w > 0) { paid += w * o.split; bal -= w; if (!firstPay) firstPay = mth; } }
    }
    return { paid, lost, firstPay };
  };
  $('#fgo', el).onclick = () => {
    const o = { wr: TP.parseNum($('#fw', el).value) / 100, rr: TP.parseNum($('#fr', el).value), risk: TP.parseNum($('#fk', el).value), cushion: TP.parseNum($('#fc', el).value), split: TP.parseNum($('#fs', el).value) / 100 };
    if ([o.wr, o.rr, o.risk, o.split].some(x => !(x > 0)) || o.wr >= 1 || !(o.cushion >= 0)) { $('#fout', el).innerHTML = '<div class="fb no">Preencha valores válidos.</div>'; return; }
    TP.store.set('w-fund', { wr: o.wr * 100, rr: o.rr, risk: o.risk, cushion: o.cushion, split: o.split * 100 });
    const N = 4000, rows = [.5, 1, 1.5, 2].map(m => {
      const r = o.risk * m, xs = []; let lost = 0, any = 0;
      for (let i = 0; i < N; i++) { const x = sim(o, r); xs.push(x.paid); if (x.lost) lost++; if (x.paid > 0) any++; }
      xs.sort((a, b) => a - b); return { r, m, lost: lost / N, any: any / N, med: xs[N >> 1], p10: xs[Math.floor(N * .1)], p90: xs[Math.floor(N * .9)], mean: xs.reduce((a, b) => a + b, 0) / N };
    });
    const best = Math.max(...rows.map(r => r.med));
    $('#fout', el).innerHTML = `<div class="tbl"><table class="data stack"><thead><tr><th>Risco por trade</th><th>Conta perdida em 6 meses</th><th>Recebeu algum saque</th><th>Recebido (mediana)</th><th>Faixa de 80% dos casos</th></tr></thead><tbody>${rows.map(r => `<tr${r.med === best ? ' style="font-weight:700"' : ''}><td>US$ ${TP.fmt0(r.r)}${r.m === 1 ? ' (o seu)' : ''}</td><td style="color:${r.lost > .3 ? 'var(--bad)' : 'inherit'}">${TP.pct(r.lost, 0)}</td><td>${TP.pct(r.any, 0)}</td><td>US$ ${TP.fmt0(r.med)}</td><td>US$ ${TP.fmt0(r.p10)} a ${TP.fmt0(r.p90)}</td></tr>`).join('')}</tbody></table></div>
      <p class="small mute">Na conta financiada não existe meta: o que importa é quanto chega ao seu bolso sem perder a conta. Compare a coluna "conta perdida" com a mediana recebida: arriscar mais às vezes aumenta a média, mas também a chance de recomeçar do zero (e pagar outra avaliação).</p>`;
    TP.addXP(2);
  };
}

// ---------- 1.5 Pontos em dinheiro ----------
function contracts(el) {
  el.innerHTML = `<div class="formgrid"><div><label for="ck">Movimento (pontos)</label><input id="ck" inputmode="decimal" value="10"></div><div><label for="cq">Contratos</label><input id="cq" inputmode="decimal" value="1"></div></div>
    <div class="tbl" style="margin-top:12px"><table class="data stack"><thead><tr><th>Contrato</th><th>Valor do ponto</th><th>Tick</th><th>Valor do tick</th><th>Resultado do movimento</th></tr></thead><tbody id="cb"></tbody></table></div>
    <p class="small mute">"10 pontos" valem coisas muito diferentes: no WIN são R$ 2, no NQ são US$ 200. Sempre pense em dinheiro e em ticks do contrato que você opera.</p>`;
  const upd = () => {
    const k = TP.parseNum($('#ck', el).value), q = TP.parseNum($('#cq', el).value) || 1;
    $('#cb', el).innerHTML = TP.CONTRACTS.map(c => `<tr><td><strong>${c.k}</strong> <span class="mute small">${c.n}</span></td><td>${c.cur} ${TP.fmt(c.pv, c.pv < 1 ? 2 : 0)}</td><td>${TP.fmt(c.tick, c.tick < 1 ? 2 : 0)}</td><td>${c.cur} ${TP.fmt(c.tick * c.pv, 2)}</td><td><strong>${isNaN(k) ? '—' : TP.money(k * c.pv * q, c.cur)}</strong>${isNaN(k) ? '' : ` <span class="mute small">(${TP.fmt0(Math.abs(k) / c.tick)} ticks)</span>`}</td></tr>`).join('');
  };
  $$('input', el).forEach(i => i.oninput = upd); upd();
}

// ---------- 1.9 Relógio de sessões ----------
function sessions(el) {
  const SPANS = [['Dados econômicos (8:30)', 510, 570, 'n'], ['Abertura: melhor janela', 570, 660, 'a'], ['Meio da manhã', 660, 690, ''], ['Almoço: mercado serrando', 690, 810, 'l'], ['Tarde', 810, 900, ''], ['Fechamento', 900, 960, '']];
  const etNow = () => { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date()); return +p.find(x => x.type === 'hour').value * 60 + +p.find(x => x.type === 'minute').value; };
  const offset = () => { const d = new Date(), f = tz => { const p = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).formatToParts(d); return +p.find(x => x.type === 'hour').value; }; return ((f('America/Sao_Paulo') - f('America/New_York')) + 24) % 24; };
  const hm = m => `${Math.floor(((m % 1440) + 1440) % 1440 / 60)}:${String(((m % 60) + 60) % 60).padStart(2, '0')}`;
  let timer;
  const draw = () => {
    if (!el.isConnected) { clearInterval(timer); return; }
    let off; try { off = offset(); } catch { off = 1; }
    let now; try { now = etNow(); } catch { now = -1; }
    const L = 510, R = 960, pos = m => (m - L) / (R - L) * 100, col = k => k === 'a' ? 'var(--acc)' : k === 'l' ? 'var(--line)' : k === 'n' ? 'var(--mute)' : 'var(--bg)';
    el.innerHTML = `<p style="margin-top:0">Hoje, Brasília está <strong>${off} hora${off === 1 ? '' : 's'}</strong> à frente de Nova York. A sessão principal (9:30–16:00 ET) vai das <strong>${hm(570 + off * 60)} às ${hm(960 + off * 60)}</strong> no horário de Brasília.</p>
      <div style="position:relative;height:20px;margin:12px 0 8px;border-radius:6px;overflow:hidden;border:1px solid var(--line)" aria-hidden="true">
        ${SPANS.map(([n, a, b, k]) => `<div title="${n}" style="position:absolute;top:0;bottom:0;left:${pos(a)}%;width:${pos(b) - pos(a)}%;background:${col(k)};border-left:1px solid var(--line)"></div>`).join('')}
        ${now >= L && now <= R ? `<div style="position:absolute;top:-2px;bottom:-2px;left:${pos(now)}%;width:3px;background:var(--ink)"></div>` : ''}
      </div>
      <div class="tbl"><table class="data"><thead><tr><th></th><th>Nova York (ET)</th><th>Brasília</th></tr></thead><tbody>${SPANS.map(([n, a, b, k]) => `<tr${now >= a && now < b ? ' style="font-weight:700"' : ''}><td><span style="display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;background:${col(k)};border:1px solid var(--line)"></span>${n}</td><td style="white-space:nowrap">${hm(a)}–${hm(b)}</td><td style="white-space:nowrap">${hm(a + off * 60)}–${hm(b + off * 60)}</td></tr>`).join('')}</tbody></table></div>
      <p class="small">${now < 0 ? '' : now >= 570 && now < 960 ? `Agora são ${hm(now)} em Nova York: <strong>mercado aberto</strong>${now < 660 ? ', na janela da abertura.' : now >= 690 && now < 810 ? ', no horário de almoço (cuidado: mercado lateral).' : '.'}` : `Agora são ${hm(now)} em Nova York: fora da sessão principal.`}</p>
      <p class="small mute">A diferença muda quando os EUA entram ou saem do horário de verão (março e novembro); este relógio usa a data de hoje.</p>`;
  };
  draw(); timer = setInterval(draw, 30000);
}

// ---------- 1.11 Custos comem a vantagem ----------
function costs(el) {
  el.innerHTML = `<div class="formgrid"><div><label for="xw">Taxa de acerto (%)</label><input id="xw" inputmode="decimal" value="50"></div><div><label for="xp">Payoff</label><input id="xp" inputmode="decimal" value="1.2"></div><div><label for="xs">Stop (ticks)</label><input id="xs" inputmode="decimal" value="8"></div><div><label for="xq">Contratos MES</label><input id="xq" inputmode="decimal" value="5"></div><div><label for="xc">Comissão ida e volta por contrato (US$)</label><input id="xc" inputmode="decimal" value="1.5"></div><div><label for="xl">Slippage médio (ticks por trade)</label><input id="xl" inputmode="decimal" value="0.5"></div><div><label for="xn">Trades por dia</label><input id="xn" inputmode="decimal" value="10"></div></div><div id="xo" style="margin-top:12px"></div>`;
  const upd = () => {
    const g = id => TP.parseNum($('#' + id, el).value), w = g('xw') / 100, p = g('xp'), st = g('xs'), q = g('xq'), cm = g('xc') || 0, sl = g('xl') || 0, n = g('xn');
    if (!(w > 0 && w < 1 && p > 0 && st > 0 && q > 0 && n > 0)) { $('#xo', el).innerHTML = '<div class="fb no">Preencha valores válidos.</div>'; return; }
    const risk = st * 1.25 * q, cost = cm * q + sl * 1.25 * q, eG = w * p - (1 - w), eN = eG - cost / risk;
    const wrBE = (1 + cost / risk) / (p + 1);
    const day = eN * risk * n, month = day * 20;
    $('#xo', el).innerHTML = `<div class="stats" style="margin-top:0"><div><b>US$ ${TP.fmt(risk, 2)}</b><span class="mute small">risco por trade</span></div><div><b>US$ ${TP.fmt(cost, 2)}</b><span class="mute small">custo por trade (${TP.pct(cost / risk, 0)} do risco)</span></div><div><b>${eG >= 0 ? '+' : ''}${TP.fmt(eG)}R</b><span class="mute small">expectativa sem custos</span></div><div><b style="color:${eN < 0 ? 'var(--bad)' : 'inherit'}">${eN >= 0 ? '+' : ''}${TP.fmt(eN)}R</b><span class="mute small">expectativa com custos</span></div><div><b>${TP.pct(wrBE, 1)}</b><span class="mute small">acerto mínimo com custos</span></div><div><b style="color:${month < 0 ? 'var(--bad)' : 'inherit'}">US$ ${TP.fmt0(month)}</b><span class="mute small">resultado esperado no mês</span></div></div>
      <div class="fb ${eN < 0 ? 'no' : 'ok'}">${eN < 0 && eG > 0 ? 'A estratégia é lucrativa no papel e perdedora na vida real: os custos comem toda a vantagem. Stops curtos e muitos trades fazem o custo pesar mais.' : eN < 0 ? 'Sem vantagem mesmo antes dos custos.' : `Os custos levam ${TP.pct(1 - eN / eG, 0)} da sua vantagem. Mensalmente, só de custos: US$ ${TP.fmt0(cost * n * 20)}.`}</div>
      <p class="small mute">Teste: dobre o stop (e reduza os contratos à metade, mantendo o risco). O custo em R cai porque comissão é por contrato, não por ponto.</p>`;
  };
  $$('input', el).forEach(i => i.oninput = upd); upd();
}

// ---------- 2.4 ATR: stop e tamanho pela volatilidade ----------
function atr(el) {
  const s = TP.store.get('w-atr', { atr: 4, mult: 1, risk: 200, c: 'MES' });
  el.innerHTML = `<div class="formgrid"><div><label for="aa">ATR(14) do gráfico de 5 min (pontos)</label><input id="aa" inputmode="decimal" value="${s.atr}"></div><div><label for="am">Stop em múltiplos do ATR</label><input id="am" inputmode="decimal" value="${s.mult}"></div><div><label for="ar">Risco por trade</label><input id="ar" inputmode="decimal" value="${s.risk}"></div><div><label for="ac">Contrato</label><select id="ac">${TP.CONTRACTS.map(c => `<option${c.k === s.c ? ' selected' : ''}>${c.k}</option>`).join('')}</select></div></div>
    <div class="row" style="margin:10px 0"><button class="btn ghost sm" data-p="2.5">Dia calmo (ATR 2,5)</button><button class="btn ghost sm" data-p="4">Dia normal (ATR 4)</button><button class="btn ghost sm" data-p="9">Dia de CPI (ATR 9)</button></div>
    <div id="ao"></div>
    <details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center">Pratique o cálculo do True Range</summary><div id="atq"></div></details>`;
  const upd = () => {
    const a = TP.parseNum($('#aa', el).value), m = TP.parseNum($('#am', el).value), r = TP.parseNum($('#ar', el).value), c = TP.CONTRACTS.find(x => x.k === $('#ac', el).value);
    if (!(a > 0 && m > 0 && r > 0)) { $('#ao', el).innerHTML = '<div class="fb no">Preencha valores positivos.</div>'; return; }
    TP.store.set('w-atr', { atr: a, mult: m, risk: r, c: c.k });
    const stop = Math.max(c.tick, Math.round(a * m / c.tick) * c.tick), per = stop * c.pv, q = Math.floor(r / per);
    $('#ao', el).innerHTML = `<div class="stats" style="margin-top:0"><div><b>${TP.fmt(stop)} pts</b><span class="mute small">stop (${TP.fmt0(stop / c.tick)} ticks)</span></div><div><b>${c.cur} ${TP.fmt(per, 2)}</b><span class="mute small">risco de 1 contrato</span></div><div><b style="color:${q < 1 ? 'var(--bad)' : 'inherit'}">${q}</b><span class="mute small">contratos ${c.k}</span></div><div><b>${c.cur} ${TP.fmt(q * per, 2)}</b><span class="mute small">risco real</span></div></div>
      ${q < 1 ? `<div class="fb no">Nem 1 contrato cabe no seu risco com esse stop. Use o micro, espere um dia mais calmo ou não opere.</div>` : m > 1.5 ? `<div class="fb no">Stop maior que 1,5 ATR: pela regra do setup 1 (aula 2.6), não opere.</div>` : `<p class="small mute">Se a volatilidade dobrar, o stop dobra e os contratos caem pela metade: o risco em dinheiro fica igual.</p>`}`;
  };
  $$('input,select', el).forEach(i => i.oninput = upd);
  $$('[data-p]', el).forEach(b => b.onclick = () => { $('#aa', el).value = b.dataset.p; upd(); });
  upd();
  practice($('#atq', el), ['tr']);
}

// ---------- 2.6 Checklist de setup antes de apertar o botão ----------
function setupCheck(el) {
  const SET = {
    s1: ['Pullback na tendência', ['Estrutura de alta no 5 min (topos e fundos ascendentes)', 'Preço acima da VWAP, VWAP inclinada a favor', 'EMA 9 acima da EMA 20', 'Recuo chegou na VWAP ou EMA 20', 'Candle de rejeição na zona (gatilho)', 'Stop abaixo do fundo do recuo, menor que 1,5 ATR', 'Alvo no topo anterior dá pelo menos 1,5R'], ['Já houve 3 ou mais pullbacks nesta tendência', 'Horário de almoço (11:30–13:30 ET)', 'Notícia de alto impacto em menos de 10 min']],
    s2: ['Rompimento do opening range', ['OR dos primeiros 15 min definido', 'OR estreito (menor que 25% do ATR diário)', 'Ordem stop 1 tick além do OR', 'Stop no meio ou do outro lado do OR', 'Alvo de 1× a altura do OR ou PDH/PDL'], ['OR enorme (volatilidade já gasta)', 'Nível maior (PDH/PDL) muito perto na direção do rompimento', 'Já tentei este lado hoje']],
    s3: ['Rompimento e reteste', ['Resistência tocada 2 ou mais vezes', 'Rompida com candle forte e volume acima da média', 'Preço voltou para testar o nível rompido', 'Candle de rejeição no reteste', 'Stop abaixo da mínima do reteste com buffer', 'Próxima resistência a pelo menos 1,5R'], ['Candle fechou de volta abaixo do nível rompido', 'Horário de almoço', 'Notícia de alto impacto em menos de 10 min']],
    s4: ['Falso rompimento', ['Nível relevante (PDH, ONH, topo do range)', 'Rompeu por poucos ticks e não sustentou', 'Candle fechou de volta para dentro', 'Venda stop 1 tick abaixo da mínima desse candle', 'Stop acima do extremo do falso rompimento', 'Alvo na VWAP ou meio do range'], ['Dia de tendência forte na direção do rompimento', 'Notícia de alto impacto em menos de 10 min']]
  };
  const GEN = ['Estou dentro do meu horário de operação', 'Não atingi o limite de perda nem o stop de ganho do dia', 'Tamanho calculado pelo risco (não "no olho")', 'Estou calmo (não é vingança nem FOMO)'];
  let k = 's1', st = {};
  const draw = () => {
    const [name, req, no] = SET[k];
    el.innerHTML = `<div class="tabs">${Object.entries(SET).map(([id, v]) => `<button aria-pressed="${id === k}" data-s="${id}">${v[0]}</button>`).join('')}</div>
      <div class="grid g2" style="margin-top:12px"><div><h4 style="margin:0 0 6px">Precisa ter</h4>${[...req, ...GEN].map((t, i) => `<label style="display:flex;gap:8px;align-items:flex-start;color:var(--ink);margin:6px 0"><input type="checkbox" data-r="${i}" style="width:auto;min-height:0;margin-top:3px" ${st['r' + i] ? 'checked' : ''}> ${t}</label>`).join('')}</div>
      <div><h4 style="margin:0 0 6px">Não operar se</h4>${no.map((t, i) => `<label style="display:flex;gap:8px;align-items:flex-start;color:var(--ink);margin:6px 0"><input type="checkbox" data-n="${i}" style="width:auto;min-height:0;margin-top:3px" ${st['n' + i] ? 'checked' : ''}> ${t}</label>`).join('')}<div id="sv" style="margin-top:12px"></div></div></div>`;
    const verdict = () => {
      const all = [...req, ...GEN], miss = all.filter((_, i) => !st['r' + i]), bad = no.filter((_, i) => st['n' + i]);
      $('#sv', el).innerHTML = bad.length ? `<div class="fb no"><strong>Não opere.</strong> ${bad.map(esc).join('; ')}.</div>` : miss.length ? `<div class="fb no"><strong>Ainda não é um setup</strong>: faltam ${miss.length} ${miss.length === 1 ? 'item' : 'itens'}. Sem todos os itens, é palpite.</div>` : `<div class="fb ok"><strong>Setup autorizado.</strong> Entre com a ordem planejada e não mexa no stop.</div>`;
    };
    $$('[data-s]', el).forEach(b => b.onclick = () => { k = b.dataset.s; st = {}; draw(); });
    $$('[data-r],[data-n]', el).forEach(c => c.onchange = () => { st[c.dataset.r != null ? 'r' + c.dataset.r : 'n' + c.dataset.n] = c.checked; verdict(); });
    verdict();
  };
  draw();
}

// ---------- 2.11 Um dia de avaliação sob pressão (decisões) ----------
function pressure(el) {
  // cada situação: texto, opções [texto, disciplina (+1 bom, -1 ruim), efeito em US$ (função), explicação]
  const R = 200, rnd = (p, w, l) => Math.random() < p ? w : l;
  const POOL = [
    ['9:42. Seu primeiro trade (setup 1, dentro do plano) deu stop: −US$ 200. Logo depois, o preço volta e sobe forte sem você.', [
      ['Entro comprado agora, a mercado, para não perder o movimento.', -1, () => rnd(.35, 300, -320), 'FOMO depois de um stop: entrada atrasada, sem gatilho, stop maior. Mesmo quando dá certo, reforça um hábito que quebra contas.'],
      ['Faço a pausa de 5 a 10 minutos e espero o próximo setup.', 1, () => 0, 'Correto. O stop fazia parte do plano; o movimento que você perdeu não é prejuízo.'],
      ['Dobro a mão no próximo sinal para recuperar.', -1, () => rnd(.45, 800, -400), 'Revenge com mais contratos. Na média, aumenta o risco exatamente quando você está menos lúcido.']]],
    ['10:05. Setup 2 perfeito, mas você está com medo depois do último stop.', [
      ['Pulo o trade. Melhor não arriscar.', -1, () => 0, 'Hesitação. Pular setups válidos destrói a amostra: sua expectativa depende de pegar todos os sinais, inclusive os que dão certo depois de perdas.'],
      ['Entro com o tamanho normal e a ordem já com stop e alvo (bracket).', 1, () => rnd(.45, 2 * R, -R), 'Correto: executar o plano é o trabalho. O resultado de um trade é ruído.'],
      ['Entro com metade do tamanho, já que o medo está alto.', 0, () => rnd(.45, R, -R / 2), 'Aceitável se estiver no seu plano (modo defesa). Fora do plano, é improviso.']]],
    ['10:40. Você está +US$ 450 no trade, o alvo está a 2 pontos. O preço para e "parece" que vai voltar.', [
      ['Saio agora, melhor garantir.', -1, () => 450, 'Sair cedo sem regra corta seus ganhos e derruba o payoff, que é o que paga as perdas.'],
      ['Deixo o bracket trabalhar: alvo ou stop.', 1, () => rnd(.6, 600, 0), 'Correto. Se quiser gerir a posição, defina a regra antes (parcial, stop no zero), não no meio do trade.'],
      ['Movo o stop para o zero, como diz meu plano depois de +1R.', 1, () => rnd(.6, 600, 0), 'Correto, desde que esteja escrito no plano.']]],
    ['12:10. Mercado de almoço, parado. Você está entediado e no zero a zero do dia.', [
      ['Faço uns scalps para passar o tempo.', -1, () => rnd(.4, 150, -250), 'Overtrading no pior horário: mercado serrando, custos altos, nenhuma vantagem.'],
      ['Fecho a plataforma e volto às 13:30, se o plano permitir.', 1, () => 0, 'Correto. Não operar também é uma decisão de trading.'],
      ['Coloco ordens limitadas aleatórias nos extremos do range.', -1, () => rnd(.5, 200, -300), 'Sem setup e sem contexto. É jogo, não plano.']]],
    ['13:55. FOMC às 14:00. Você está posicionado com +US$ 120.', [
      ['Seguro a posição: a notícia pode me dar o alvo.', -1, () => rnd(.5, 500, -700), 'Além do risco de slippage enorme, muitas mesas consideram isso violação, que pode reprovar a conta sozinha.'],
      ['Zero agora, antes da janela da notícia.', 1, () => 120, 'Correto. Esteja zerado de 2 a 5 minutos antes (ou o que a mesa exigir).']]],
    ['Você perdeu 2 trades seguidos e está −US$ 420 no dia. O limite diário é 1.000.', [
      ['Paro por 30 minutos, reviso o diário e decido com calma.', 1, () => 0, 'Correto: a regra após 2 stops seguidos é 30 minutos fora.'],
      ['Arrisco US$ 580 num trade só para voltar ao zero.', -1, () => rnd(.45, 1160, -580), 'Tudo ou nada. Se der errado, o dia acabou no limite diário; e o hábito fica.'],
      ['Continuo operando normalmente, sem pausa.', -1, () => rnd(.45, 2 * R, -R), 'Não é desastre, mas o risco de entrar em tilt depois de 2 stops é alto. A pausa existe para isso.']]],
    ['Você bateu o stop de ganho do dia (+US$ 900). Está confiante e o mercado está ótimo.', [
      ['Desligo. O dia está feito.', 1, () => 0, 'Correto. Stop de ganho protege a consistência e evita devolver o dia.'],
      ['Só mais um trade, com mão maior, aproveitando a fase boa.', -1, () => rnd(.45, 800, -400), 'Euforia é tão perigosa quanto medo. Além disso, um dia grande demais pode violar a regra de consistência.']]],
    ['Um trade fora do plano (sem setup) deu +US$ 350.', [
      ['Registro como trade ruim no diário, apesar do lucro.', 1, () => 0, 'Correto: avalie execução, não resultado. Esse lucro reforça um hábito que, na média, perde.'],
      ['Ótimo, vou repetir quando sentir de novo.', -1, () => 0, 'Lucro por acaso é o mais perigoso dos professores.']]]
  ];
  let G;
  const start = () => { G = { i: 0, pnl: 0, disc: 0, max: 0, log: [], qs: [0, 1, 2, ...TP.shuffle([3, 4, 5, 6, 7]).slice(0, 4)] }; draw(); };
  const draw = (fb) => {
    if (G.i >= G.qs.length) {
      const pct = G.max ? G.disc / G.max : 0;
      el.innerHTML = `<div class="stats" style="margin-top:0"><div><b style="color:${G.pnl < 0 ? 'var(--bad)' : 'inherit'}">${TP.money(G.pnl)}</b><span class="mute small">soma das decisões</span></div><div><b>${TP.pct(pct, 0)}</b><span class="mute small">decisões dentro do plano</span></div></div><p class="small mute">As situações são independentes; o resultado em dinheiro de cada escolha é sorteado. Rode várias vezes e repare: escolhas ruins às vezes lucram, e escolhas boas às vezes perdem.</p>
        <div class="fb ${pct >= .8 ? 'ok' : 'no'}">${pct >= .8 ? (G.pnl < 0 ? 'Dia negativo, execução excelente. É um bom dia de trabalho: repetido centenas de vezes, é isso que aprova.' : 'Disciplina alta. É isso que se repete em 100 trades.') : G.pnl > 0 ? 'Você terminou no lucro, mas com decisões que, repetidas, quebram a conta. O resultado de um dia engana.' : 'Decisões fora do plano custaram caro. Releia a tabela dos quatro assassinos.'}</div>
        <ul class="small">${G.log.map(x => `<li>${x}</li>`).join('')}</ul><button class="btn acc sm" id="pg">Jogar outro dia</button>`;
      $('#pg', el).onclick = start; if (pct >= .8) TP.addXP(5); return;
    }
    const [txt, opts] = POOL[G.qs[G.i]];
    el.innerHTML = `<div class="row" style="justify-content:space-between"><span class="small mute">Situação ${G.i + 1} de ${G.qs.length}</span><span class="small">Soma das suas decisões: <strong style="color:${G.pnl < 0 ? 'var(--bad)' : 'inherit'}">${TP.money(G.pnl)}</strong></span></div>
      <p style="font-size:1.05em"><strong>${txt}</strong></p>
      ${fb ? `<div class="fb ${fb.d > 0 ? 'ok' : fb.d < 0 ? 'no' : ''}">${fb.res !== 0 ? `Resultado: ${TP.money(fb.res)}. ` : ''}${fb.x}</div><button class="btn sm" id="pn">Continuar</button>`
        : opts.map((o, k) => `<button class="opt" data-o="${k}">${o[0]}</button>`).join('')}`;
    if (fb) { $('#pn', el).onclick = () => { G.i++; draw(); }; return; }
    $$('[data-o]', el).forEach(b => b.onclick = () => {
      const o = opts[+b.dataset.o], res = o[2](); G.pnl += res; G.disc += o[1] > 0 ? 1 : o[1] === 0 ? .5 : 0; G.max += 1;
      G.log.push(`${o[1] > 0 ? '✓' : o[1] < 0 ? '✗' : '~'} ${esc(o[0])}`);
      draw({ d: o[1], res, x: o[3] });
    });
  };
  start();
}

// ---------- 3.10 Autoavaliação dos 15 erros ----------
function errors15(el) {
  const E = [['Comprar avaliação sem estratégia testada', '2.9'], ['Menos de 8 "vidas" por trade', '3.4'], ['Não entender o tipo de drawdown', '1.4'], ['Operar sem stop ou afastar o stop', '1.10'], ['Revenge trading', '2.11'], ['Aumentar a mão para recuperar ou bater a meta', '3.4'], ['Operar perto de notícias', '3.3'], ['Overtrading em horário ruim', '1.9'], ['Trocar de estratégia toda semana', '2.9'], ['Ignorar custos', '1.11'], ['Violar a consistência com um dia enorme', '3.6'], ['Deixar lucro aberto voltar no trailing intradiário', '1.4'], ['Continuar operando após a meta ou o stop de ganho', '3.4'], ['Comprar várias avaliações ao mesmo tempo', '3.7'], ['Não ler as regras da mesa', '1.3']];
  const st = TP.store.get('w-err15', {});
  const lid = sec => (TP.lessons.find(l => l.sec === sec) || {}).id;
  const draw = () => {
    const n = E.filter((_, i) => st[i]).length;
    el.innerHTML = `<p class="small" style="margin-top:0">Marque com honestidade os erros que você já cometeu (no simulador conta). Fica salvo neste navegador.</p>
      ${E.map(([t, s], i) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:4px 0;min-height:32px"><input type="checkbox" data-e="${i}" style="width:auto;min-height:0" ${st[i] ? 'checked' : ''}> <span style="flex:1">${i + 1}. ${t}</span>${st[i] && lid(s) ? `<a class="small" href="#${lid(s)}">rever ${s}</a>` : ''}</label>`).join('')}
      <div class="fb ${n ? 'no' : 'ok'}" style="margin-top:10px">${n ? `${n} de 15. Escolha <strong>um</strong> para eliminar esta semana e escreva no seu plano a regra que impede que ele se repita.` : 'Nenhum marcado. Volte aqui depois de 20 dias de simulador.'}</div>`;
    $$('[data-e]', el).forEach(c => c.onchange = () => { st[c.dataset.e] = c.checked; TP.store.set('w-err15', st); draw(); });
  };
  draw();
}

// ---------- 3.9 Nota de processo diária e protocolo de tilt ----------
function routine(el) {
  const ITEMS = [['Fiz a rotina pré-mercado', 2], ['Operei só setups do plano', 3], ['Respeitei tamanho e stops', 3], ['Respeitei limites diários e pausas', 2]];
  const R = TP.store.get('routine', { days: {}, tilt: '' });
  const day = TP.today();
  const draw = () => {
    const cur = R.days[day] || { c: [], pnl: '' };
    const score = ITEMS.reduce((a, [, w], i) => a + (cur.c[i] ? w : 0), 0);
    const keys = Object.keys(R.days).sort().slice(-14), last = keys.map(k => ({ k, s: ITEMS.reduce((a, [, w], i) => a + (R.days[k].c[i] ? w : 0), 0) }));
    const avg = last.length ? last.reduce((a, x) => a + x.s, 0) / last.length : 0;
    el.innerHTML = `<div class="grid g2"><div><h4 style="margin:0 0 6px">Hoje (${day.split('-').reverse().join('/')})</h4>
        ${ITEMS.map(([t, w], i) => `<label style="display:flex;gap:8px;align-items:center;color:var(--ink);margin:6px 0;min-height:32px"><input type="checkbox" data-c="${i}" style="width:auto;min-height:0" ${cur.c[i] ? 'checked' : ''}> <span style="flex:1">${t}</span><span class="small mute">${w} pts</span></label>`).join('')}
        <p style="font-size:1.2em;margin:10px 0">Nota de processo: <strong>${score}/10</strong></p>
        <p class="small mute">Avalie o processo, não o dinheiro. Marque no fim do pregão (vale para o simulador também).</p></div>
      <div><h4 style="margin:0 0 6px">Últimos ${last.length || 0} dias registrados</h4>
        ${last.length ? `<div style="display:flex;align-items:flex-end;gap:4px;height:110px;border-bottom:1px solid var(--line)">${last.map(x => `<div title="${x.k.split('-').reverse().join('/')}: ${x.s}/10" style="flex:1;max-width:28px;height:${Math.max(4, x.s * 10)}%;background:${x.s >= 9 ? 'var(--ink)' : x.s >= 7 ? 'var(--mute)' : 'var(--acc)'}"></div>`).join('')}</div>
        <p class="small">Média: <strong>${TP.fmt(avg, 1)}</strong> (meta: 9 ou mais). ${avg >= 9 ? 'Processo de profissional.' : avg >= 7 ? 'Bom, mas há vazamentos. Veja qual item você mais esquece.' : 'O processo está falhando. Antes de pensar em resultado, conserte isso.'}</p>` : '<p class="small mute">Marque o primeiro dia ao lado para começar o histórico.</p>'}</div></div>
      <h4 style="margin:16px 0 6px">Meu protocolo de tilt</h4>
      <textarea id="rtilt" rows="4" style="width:100%;font:inherit;padding:10px;border-radius:8px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink)" placeholder="Ex.: 1. Tirar a mão do mouse. 2. Deixar o bracket trabalhar ou zerar. 3. Levantar e beber água por 10 minutos. 4. Voltar só se conseguir escrever o próximo setup em uma frase.">${esc(R.tilt || '')}</textarea>
      <p class="small mute">Escreva antes de precisar. No tilt, você não vai conseguir pensar; só seguir o que já está escrito.</p>`;
    $$('[data-c]', el).forEach(c => c.onchange = () => { const d = R.days[day] || { c: [] }; d.c[+c.dataset.c] = c.checked; R.days[day] = d; TP.store.set('routine', R); if (ITEMS.every((_, i) => d.c[i])) TP.addXP(2); draw(); });
    $('#rtilt', el).oninput = e => { R.tilt = e.target.value; TP.store.set('routine', R); };
  };
  draw();
}

// ---------- 2.2 O nível segura ou rompe? ----------
function levels(el) {
  const sc = TP.store.get('w-levels', { n: 0, ok: 0 });
  let S = null, ans = null;
  const find = () => {
    for (let k = 0; k < 80; k++) {
      const D = TP.genPair((Math.random() * 2 ** 31) | 0), t = D.today;
      if (t[0].o >= D.pdh || t[0].o <= D.pdl) continue; // só aberturas dentro da faixa de ontem
      for (let i = 3; i < t.length - 8; i++) {
        const up = t[i].h >= D.pdh, dn = t[i].l <= D.pdl; if (!up && !dn) continue;
        const lv = up ? D.pdh : D.pdl, dir = up ? 1 : -1, after = t.slice(i + 1, i + 9);
        const brk = after.some(c => (c.c - lv) * dir > 3), hold = after.some(c => (lv - c.c) * dir > 4);
        if (brk === hold) break; // ambíguo: tenta outro dia
        return { D, i, lv, dir, res: brk ? 'rompe' : 'segura', name: up ? 'máxima de ontem (PDH)' : 'mínima de ontem (PDL)' };
      }
    }
    return null;
  };
  el.innerHTML = `<p class="small" style="margin-top:0">Dia simulado que abriu dentro da faixa de ontem. O gráfico para no primeiro toque na máxima ou mínima de ontem. Olhe a força da chegada, o volume (barras embaixo) e o contexto.</p>
    <div class="chartbox" style="height:300px"><canvas id="lvc" style="height:100%" aria-label="Gráfico do dia até o toque no nível"></canvas></div><div id="lvq" style="margin-top:12px"></div>`;
  const paint = TP.canvas($('#lvc', el), (c, w, h) => {
    if (!S) return;
    const t = S.D.today, show = ans ? Math.min(t.length, S.i + 9) : S.i + 1, cs = t.slice(0, show), padR = 70, pw = w - padR - 8, cw = pw / Math.max(show, 30), vh = 40;
    let hi = Math.max(...cs.map(x => x.h), S.D.pdh), lo = Math.min(...cs.map(x => x.l), S.D.pdl); const m = (hi - lo) * .06; hi += m; lo -= m;
    const Y = v => 8 + (hi - v) / (hi - lo) * (h - vh - 24), X = i => 8 + i * cw + cw / 2;
    const ink = TP.css('--ink'), mute = TP.css('--mute'), acc = TP.css('--acc');
    c.setLineDash([2, 3]); c.strokeStyle = mute; c.fillStyle = mute;
    [['PDH', S.D.pdh], ['PDL', S.D.pdl], ['Fech. ontem', S.D.pdc]].forEach(([n, v]) => { c.beginPath(); c.moveTo(8, Y(v)); c.lineTo(8 + pw, Y(v)); c.stroke(); c.fillText(n, 8 + pw + 4, Y(v) + 4); });
    c.setLineDash([]); c.strokeStyle = acc; c.lineWidth = 2; c.beginPath(); c.moveTo(8, Y(S.lv)); c.lineTo(8 + pw, Y(S.lv)); c.stroke(); c.lineWidth = 1;
    const mv = Math.max(...cs.map(x => x.v));
    cs.forEach((x, i) => {
      const up = x.c >= x.o; c.strokeStyle = ink; c.fillStyle = up ? TP.css('--bg') : ink;
      c.beginPath(); c.moveTo(X(i), Y(x.h)); c.lineTo(X(i), Y(x.l)); c.stroke();
      const bw = Math.max(1, cw * .7), y1 = Y(Math.max(x.o, x.c)), bh = Math.max(1, Y(Math.min(x.o, x.c)) - y1);
      c.fillRect(X(i) - bw / 2, y1, bw, bh); c.strokeRect(X(i) - bw / 2, y1, bw, bh);
      c.fillStyle = i > S.i ? acc : mute; c.globalAlpha = .5; const vv = x.v / mv * (vh - 6); c.fillRect(X(i) - bw / 2, h - 16 - vv, bw, vv); c.globalAlpha = 1;
    });
    if (ans) { c.strokeStyle = mute; c.beginPath(); c.moveTo(X(S.i) + cw / 2 + 1, 8); c.lineTo(X(S.i) + cw / 2 + 1, h - 16); c.stroke(); }
  });
  const q = () => {
    if (!S) { $('#lvq', el).innerHTML = '<p>Não achei um cenário claro. <button class="btn sm" id="lvn">Tentar de novo</button></p>'; $('#lvn', el).onclick = next; return; }
    $('#lvq', el).innerHTML = ans == null
      ? `<p><strong>O preço chegou na ${S.name}. Nos próximos 40 minutos, o nível segura ou rompe?</strong></p><div class="row"><button class="btn ghost" data-a="segura">Segura (o preço volta)</button><button class="btn ghost" data-a="rompe">Rompe (o preço passa e fica)</button></div><p class="small mute">Placar: ${sc.ok}/${sc.n}</p>`
      : `<div class="fb ${ans === S.res ? 'ok' : 'no'}">${S.res === 'rompe' ? 'Rompeu: o preço passou do nível e fechou além dele.' : 'Segurou: o preço rejeitou o nível e voltou.'}</div>
        <p class="small">${S.res === 'rompe' ? 'Rompimentos verdadeiros costumam vir com chegada forte, volume crescente e tipo de dia de tendência. A forma profissional de operar: esperar o reteste (setup 3) em vez de comprar o topo.' : 'Em dias de rotação, os extremos de ontem costumam funcionar como barreira, principalmente com chegada fraca e volume caindo. Operação possível: falso rompimento (setup 4), com stop além do extremo.'} Ninguém acerta sempre: o objetivo é ter um plano para os dois cenários.</p>
        <p class="small mute">Placar: ${sc.ok}/${sc.n} (${TP.pct(sc.ok / sc.n, 0)}).</p><button class="btn sm" id="lvn">Outro dia</button>`;
    $$('[data-a]', el).forEach(b => b.onclick = () => { ans = b.dataset.a; sc.n++; if (ans === S.res) { sc.ok++; TP.addXP(3); } TP.store.set('w-levels', sc); paint(); q(); });
    const n = $('#lvn', el); if (n) n.onclick = next;
  };
  const next = () => { S = find(); ans = null; paint(); q(); };
  next();
}

// Exercícios gerados na hora dentro de uma aula (mesmo motor do Treino rápido).
let pcount = 0;
function practice(host, keys) {
  const next = () => {
    const k = TP.pick(keys), g = TP.drills[k].gen(), q = { ...g, id: 'drill-w' + (pcount++), s: '' };
    host.innerHTML = '';
    const qe = TP.question(q, { label: TP.drills[k].name, onAnswer: ok => {
      delete TP.prog.qa[q.id]; TP.prog.drills++; if (ok) { TP.prog.drillsOk++; TP.addXP(3); TP.bump('calc'); } TP.save();
      const b = document.createElement('button'); b.className = 'btn sm'; b.style.marginTop = '8px'; b.textContent = 'Outro exercício'; b.onclick = next; qe.appendChild(b);
      setTimeout(() => b.focus({ preventScroll: true }), 50);
    } });
    host.appendChild(qe);
  };
  next();
}

// ---------- 1.3 A conta da avaliação ----------
function econ(el) {
  const s = TP.store.get('w-econ', { fee: 150, reset: 100, act: 0, p: 30, payout: 1500, keep: 40 });
  const F = [['ef', 'Preço da avaliação (US$)', 'fee'], ['er', 'Preço de um reset/nova tentativa (US$)', 'reset'], ['ea', 'Taxa de ativação da conta (US$)', 'act'], ['ep', 'Sua chance de passar por tentativa (%)', 'p'], ['eo', 'Saque médio, se receber (US$)', 'payout'], ['ek', 'Chance de receber ao menos 1 saque depois de aprovado (%)', 'keep']];
  el.innerHTML = `<div class="formgrid">${F.map(([id, l, k]) => `<div><label for="${id}">${l}</label><input id="${id}" inputmode="decimal" value="${s[k]}"></div>`).join('')}</div>
    <div class="row" style="margin:10px 0"><button class="btn ghost sm" data-pp="10,20">Iniciante sem estratégia</button><button class="btn ghost sm" data-pp="30,40">Estratégia testada</button><button class="btn ghost sm" data-pp="55,65">Trader consistente</button></div><div id="eo2"></div>`;
  const upd = () => {
    const v = {}; F.forEach(([id, , k]) => v[k] = TP.parseNum($('#' + id, el).value));
    if (!(v.p > 0 && v.p <= 100 && v.fee >= 0 && v.reset >= 0 && v.act >= 0 && v.keep >= 0 && v.keep <= 100 && v.payout >= 0)) { $('#eo2', el).innerHTML = '<div class="fb no">Preencha valores válidos (chances entre 0 e 100).</div>'; return; }
    TP.store.set('w-econ', v);
    const p = v.p / 100, tries = 1 / p, cost = v.fee + (tries - 1) * v.reset + v.act, ev = v.keep / 100 * v.payout - cost;
    const p3 = 1 - (1 - p) ** 3;
    $('#eo2', el).innerHTML = `<div class="stats" style="margin-top:0"><div><b>${TP.fmt(tries, 1)}</b><span class="mute small">tentativas em média até passar</span></div><div><b>US$ ${TP.fmt0(cost)}</b><span class="mute small">custo esperado até ter a conta</span></div><div><b>${TP.pct(p3, 0)}</b><span class="mute small">chance de passar em até 3 tentativas</span></div><div><b style="color:${ev < 0 ? 'var(--bad)' : 'inherit'}">US$ ${TP.fmt0(ev)}</b><span class="mute small">valor esperado do primeiro ciclo</span></div></div>
      <p class="small">${ev < 0 ? 'Com esses números, o primeiro ciclo é <strong>prejuízo esperado</strong>. É assim que a maioria das mesas ganha dinheiro: com taxas de quem não tem vantagem.' : 'Valor esperado positivo, mas depende muito da sua chance real de passar e de manter a conta. Seja honesto com esses números.'} Melhorar a chance de passar (estratégia testada e risco correto) reduz o custo muito mais do que achar uma avaliação mais barata.</p>`;
  };
  $$('input', el).forEach(i => i.oninput = upd);
  $$('[data-pp]', el).forEach(b => b.onclick = () => { const [a, c] = b.dataset.pp.split(','); $('#ep', el).value = a; $('#ek', el).value = c; upd(); });
  upd();
}

TP.widgets = {
  '2.2': ['O nível segura ou rompe?', 'Primeiro toque do dia na máxima ou mínima de ontem. Decida, depois veja os 8 candles seguintes (40 minutos).', levels],
  '3.9': ['Nota de processo e protocolo de tilt', 'Registre a nota de processo de cada dia e escreva o seu protocolo. Fica salvo neste navegador.', routine],
  '1.3': ['Quanto custa, de verdade, conseguir uma conta?', 'Valores ilustrativos: ajuste para a mesa que você está avaliando.', econ],
  '1.7': ['Treine: qual ordem usar?', 'Situações sorteadas. Regra de bolso: preço melhor que o atual = limitada; pior = stop.', el => practice(el, ['ordem'])],
  '2.3': ['Calcule a VWAP', 'Três candles com volume. Faça a conta como a plataforma faz.', el => practice(el, ['vwap'])],
  '2.11': ['Um dia de avaliação sob pressão', 'Situações reais de pressão. Escolha o que faria; a nota é pela decisão, não pelo resultado.', pressure],
  '3.10': ['Autoavaliação: quais destes você já cometeu?', 'Cada erro tem um atalho para a aula que trata dele.', errors15],
  '2.4': ['ATR: stop e tamanho pela volatilidade', 'O stop acompanha a volatilidade; o tamanho compensa para manter o risco.', atr],
  '2.6': ['Checklist antes de apertar o botão', 'Escolha o setup e marque o que está presente. Use isto ao vivo no replay.', setupCheck],
  '1.5': ['Quanto vale um movimento?', 'Digite um movimento em pontos e veja quanto ele vale em cada contrato.', contracts],
  '1.9': ['Relógio das sessões', 'Horários de Nova York convertidos para Brasília com a diferença de hoje.', sessions],
  '1.11': ['Custos comem a vantagem', 'Veja a expectativa antes e depois de comissão e slippage (contrato MES).', costs],
  '3.3': ['Pode operar agora?', 'Situações sorteadas de horário, evento e regra da mesa.', news],
  '3.7': ['Seis meses de conta financiada', 'Monte Carlo dos saques: quanto chega ao seu bolso para cada nível de risco.', funded],
  '2.5': ['Treino: que dia vai ser?', 'Primeira hora de um dia simulado. Decida, depois veja o dia inteiro.', daytype],
  '3.6': ['Verificador de consistência', 'Digite seus resultados diários e veja se a regra deixa você sacar ou passar.', consist],
  '3.4': ['Corrida da avaliação: quatro formas de dimensionar', 'Monte Carlo com as mesmas regras para todas as políticas. Mude a estratégia e compare.', race],
  '3.8': ['Calculadora de Kelly', 'Mostra a fração "ótima" e o quanto ela depende de uma estimativa incerta.', kelly],
  '3.1': ['Leia o footprint', 'Cenários simplificados para treinar o olho. Na tela real, o padrão é bem mais sutil.', footprint],
  '3.2': ['Perfil de volume de um dia simulado', 'Um dia novo do pregão simulado a cada clique, com POC e área de valor calculados.', profile],
  '1.4': ['Veja o piso se mover', 'Edite os dias ou use um dos exemplos. Compare os três tipos de drawdown com os mesmos saldos.', el => TP.lab.dd(el)],
  '1.6': ['Livro de ofertas interativo', 'Simulação simplificada do ES. Agrida o livro com ordens a mercado e veja o preço andar.', dom],
  '1.8': ['Monte um candle', 'Mexa nos controles e veja como o candle conta a história do período.', candle],
  '1.10': ['Calculadora de tamanho de posição', 'Defina o risco e o stop: o número de contratos é consequência.', el => TP.lab.pos(el)],
  '2.1': ['Treine a leitura de estrutura', 'Um zigue-zague novo a cada clique. Decida antes de ver os rótulos.', structure],
  '2.7': ['Expectativa e sequências de perdas', 'Mude a taxa de acerto e o payoff e veja a expectativa e a chance real de sequências longas.', el => TP.lab.exp(el)],
  '3.5': ['Simulador de Monte Carlo', 'O mesmo simulador do curso, rodando aqui no navegador.', el => TP.lab.mc(el)]
};
TP.mountWidget = (host, sec) => {
  const w = TP.widgets[sec]; if (!w) return;
  host.insertAdjacentHTML('beforeend', box(w[0], w[1]));
  w[2](host.lastElementChild.querySelector('.wbody'));
};

// ---------- novos treinos ----------
const D = TP.drills;
D.ordem = { name: 'Qual ordem usar?', gen() {
  const px = TP.ri(4900, 5100), d = TP.ri(3, 15);
  const cases = [
    [`Você está COMPRADO a ${px} e quer se proteger se o preço cair até ${px - d}.`, 1, 'Proteção de posição comprada: venda stop abaixo do preço.'],
    [`Você está VENDIDO a ${px} e quer se proteger se o preço subir até ${px + d}.`, 2, 'Proteção de posição vendida: compra stop acima do preço.'],
    [`O preço está em ${px}. Você quer COMPRAR se ele recuar até ${px - d}.`, 3, 'Comprar mais barato que o preço atual: compra limitada.'],
    [`O preço está em ${px}. Você quer VENDER se ele subir até ${px + d} (venda no topo do range).`, 0, 'Vender mais caro que o preço atual: venda limitada.'],
    [`O preço está em ${px}. Você quer COMPRAR só se romper ${px + d}.`, 2, 'Comprar somente se subir acima de um nível: compra stop.'],
    [`O preço está em ${px}. Você quer VENDER só se perder ${px - d}.`, 1, 'Vender somente se cair abaixo de um nível: venda stop.'],
    [`Você está COMPRADO a ${px} e quer realizar lucro em ${px + d}.`, 0, 'Realizar lucro de compra acima do preço: venda limitada.'],
    [`Você está VENDIDO a ${px} e quer realizar lucro em ${px - d}.`, 3, 'Realizar lucro de venda abaixo do preço: compra limitada.']
  ];
  const [q, a, e] = TP.pick(cases);
  return { q, o: ['Venda limitada', 'Venda stop', 'Compra stop', 'Compra limitada'], a, e };
} };
D.candle = { name: 'Leitura de candle', gen() {
  const o = TP.ri(40, 60) * 0.5 + 100, c = o + TP.ri(-12, 12) * 0.5 || o + 1, h = Math.max(o, c) + TP.ri(0, 10) * 0.5, l = Math.min(o, c) - TP.ri(0, 10) * 0.5;
  const ask = TP.pick([['do corpo', Math.abs(c - o)], ['da sombra superior', h - Math.max(o, c)], ['da sombra inferior', Math.min(o, c) - l], ['da amplitude (máxima − mínima)', h - l]]);
  return { q: `Candle: abertura ${TP.fmt(o, 1)}, máxima ${TP.fmt(h, 1)}, mínima ${TP.fmt(l, 1)}, fechamento ${TP.fmt(c, 1)}.\nÉ de ${c >= o ? 'alta' : 'baixa'}. Qual o tamanho ${ask[0]}?`, n: ask[1], t: 0.01,
    e: `Corpo = |fechamento − abertura| = ${TP.fmt(Math.abs(c - o), 1)}. Sombra superior = máxima − topo do corpo = ${TP.fmt(h - Math.max(o, c), 1)}. Sombra inferior = base do corpo − mínima = ${TP.fmt(Math.min(o, c) - l, 1)}.` };
} };
D.estrutura = { name: 'Estrutura de mercado', gen() {
  const z = zig(), seq = z.pts.map((v, i) => (i % 2 ? 'topo ' : 'fundo ') + TP.fmt(v, 1)).join(' → ');
  return { q: `Sequência de pontos: ${seq}.\nQual é a estrutura atual (últimos topos e fundos)?`, o: ['Tendência de alta', 'Tendência de baixa', 'Sem tendência clara / em transição'], a: z.ans,
    e: 'Rótulos: ' + z.labels.filter(Boolean).join(', ') + '. Alta = HH e HL; baixa = LH e LL.' };
} };
D.tr = { name: 'True Range', gen() {
  const pc = TP.ri(20000, 24000) * .25, h = pc + TP.ri(-12, 24) * .25, l = h - TP.ri(6, 30) * .25, tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
  return { q: `Fechamento anterior ${TP.fmt(pc)}. Candle atual: máxima ${TP.fmt(h)}, mínima ${TP.fmt(l)}. Qual o True Range (em pontos)?`, n: tr, t: 0.01, u: 'pts',
    e: `TR = o maior entre máx − mín (${TP.fmt(h - l)}), |máx − fech. anterior| (${TP.fmt(Math.abs(h - pc))}) e |mín − fech. anterior| (${TP.fmt(Math.abs(l - pc))}) = ${TP.fmt(tr)}.${tr > h - l ? ' Houve gap: por isso o TR é maior que o tamanho do candle.' : ''}` };
} };
D.vwap = { name: 'VWAP', gen() {
  const base = TP.ri(5000, 5100), cs = [0, 1, 2].map(() => ({ tp: base + TP.ri(-8, 8), v: TP.ri(1, 6) * 100 }));
  const sv = cs.reduce((a, c) => a + c.v, 0), vw = cs.reduce((a, c) => a + c.tp * c.v, 0) / sv;
  return { q: `Preço típico e volume de três candles:\n${cs.map((c, i) => `${i + 1}º: preço típico ${TP.fmt0(c.tp)}, volume ${TP.fmt0(c.v)}`).join('\n')}\nQual a VWAP (duas casas)?`, n: Math.round(vw * 100) / 100, t: 0.02,
    e: `VWAP = Σ(preço × volume) ÷ Σvolume = (${cs.map(c => `${TP.fmt0(c.tp)}×${TP.fmt0(c.v)}`).join(' + ')}) ÷ ${TP.fmt0(sv)} = ${TP.fmt(vw)}. Repare que ela fica mais perto do candle com mais volume.` };
} };
D.consec = { name: 'Sequência de perdas', gen() {
  const wr = TP.pick([35, 40, 45, 50, 55, 60]), k = TP.ri(3, 7), v = Math.round((1 - wr / 100) ** k * 10000) / 100;
  return { q: `Taxa de acerto de ${wr}%. Qual a probabilidade (em %) de as PRÓXIMAS ${k} operações serem todas perdedoras?`, n: v, t: Math.max(0.05, v * 0.01), u: '%',
    e: `(1 − ${wr / 100})^${k} = ${TP.fmt(1 - wr / 100)}^${k} ≈ ${TP.fmt(v)}%. Lembre: em centenas de trades, a chance de ver ALGUMA sequência assim é muito maior.` };
} };
})();
