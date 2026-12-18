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

TP.widgets = {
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
D.consec = { name: 'Sequência de perdas', gen() {
  const wr = TP.pick([35, 40, 45, 50, 55, 60]), k = TP.ri(3, 7), v = Math.round((1 - wr / 100) ** k * 10000) / 100;
  return { q: `Taxa de acerto de ${wr}%. Qual a probabilidade (em %) de as PRÓXIMAS ${k} operações serem todas perdedoras?`, n: v, t: Math.max(0.05, v * 0.01), u: '%',
    e: `(1 − ${wr / 100})^${k} = ${TP.fmt(1 - wr / 100)}^${k} ≈ ${TP.fmt(v)}%. Lembre: em centenas de trades, a chance de ver ALGUMA sequência assim é muito maior.` };
} };
})();
