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

TP.widgets = {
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
