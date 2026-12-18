// Diário de trades: registro, estatísticas (expectativa, PF, por setup, dentro x fora do plano) e curva em R.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;
const KEY = 'journal';
const load = () => TP.store.get(KEY, []);
const calc = t => {
  const c = (TP.CONTRACTS || []).find(x => x.k === t.c) || { pv: 1, cur: 'US$' };
  const dir = /^c/i.test(t.dir) ? 1 : -1, risk = Math.abs(t.e - t.s);
  const pts = (t.x - t.e) * dir, pnl = pts * c.pv * t.q - (t.fee || 0);
  return { ...t, dirN: dir, pts, pnl, cur: c.cur, r: risk ? (pnl / (risk * c.pv * t.q)) : 0 };
};
TP.journalAdd = t => { const j = load(); j.push({ ...t, id: Date.now() + Math.random() }); TP.store.set(KEY, j.slice(-3000)); };

const statsOf = arr => {
  const n = arr.length, w = arr.filter(t => t.r > 0), l = arr.filter(t => t.r <= 0);
  const gw = w.reduce((a, t) => a + t.r, 0), gl = -l.reduce((a, t) => a + t.r, 0), tot = gw - gl;
  let run = 0, maxRun = 0, eq = 0, pk = 0, mdd = 0;
  arr.forEach(t => { run = t.r <= 0 ? run + 1 : 0; maxRun = Math.max(maxRun, run); eq += t.r; pk = Math.max(pk, eq); mdd = Math.max(mdd, pk - eq); });
  return { n, wr: n ? w.length / n : 0, aw: w.length ? gw / w.length : 0, al: l.length ? gl / l.length : 0, pf: gl ? gw / gl : (gw ? Infinity : 0), e: n ? tot / n : 0, tot, maxRun, mdd };
};

TP.views.diario = { title: 'Diário', render(el) {
  const SETUPS = ['Pullback VWAP/EMA', 'Rompimento do OR', 'Rompimento e reteste', 'Falso rompimento', 'Sem setup (impulso)', 'Pregão simulado'];
  let showSim = TP.store.get('jsim', true);
  const draft = TP.store.get('jdraft', { d: TP.today(), hora: '', c: 'MES', dir: 'Compra', setup: 'Pullback VWAP/EMA', q: 1, e: '', s: '', x: '', fee: '', plan: 'Sim', emo: '3', nota: 'A', note: '' });
  const f = (id, lab, v, type = 'text', extra = '') => `<div><label for="j-${id}">${lab}</label><input id="j-${id}" type="${type}" value="${esc(v)}" ${type === 'text' ? 'inputmode="decimal"' : ''} ${extra}></div>`;
  const sel = (id, lab, opts, v) => `<div><label for="j-${id}">${lab}</label><select id="j-${id}">${opts.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select></div>`;
  el.innerHTML = `<h1 style="margin-top:28px">Diário de trades</h1>
    <p class="mute">Registre cada operação (do simulador da sua plataforma, do pregão simulado ou real). O diário mostra o que funciona e o que destrói seu resultado. Fica salvo neste navegador; use "Copiar CSV" para levar a uma planilha.</p>
    <details class="card" ${load().length ? '' : 'open'}><summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center">Registrar operação</summary>
    <form id="jf"><div class="formgrid">
      ${f('d', 'Data', draft.d, 'date')}${f('hora', 'Hora', draft.hora, 'time')}
      ${sel('c', 'Contrato', TP.CONTRACTS.map(c => c.k), draft.c)}${sel('dir', 'Direção', ['Compra', 'Venda'], draft.dir)}
      <div><label for="j-setup">Setup</label><input id="j-setup" list="setups" value="${esc(draft.setup)}"><datalist id="setups">${SETUPS.map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>
      ${f('q', 'Contratos', draft.q)}${f('e', 'Entrada', draft.e)}${f('s', 'Stop inicial', draft.s)}${f('x', 'Saída', draft.x)}${f('fee', 'Custos totais', draft.fee)}
      ${sel('plan', 'Seguiu o plano?', ['Sim', 'Não'], draft.plan)}${sel('emo', 'Estado emocional (1–5)', ['1', '2', '3', '4', '5'], draft.emo)}${sel('nota', 'Execução', ['A', 'B', 'C'], draft.nota)}
    </div><div style="margin-top:12px"><label for="j-note">Comentário</label><input id="j-note" type="text" value="${esc(draft.note)}" placeholder="O que viu, o que sentiu, o que faria diferente"></div>
    <p id="jprev" class="small" style="font-weight:600"></p>
    <div class="row"><button class="btn acc" type="submit">Salvar operação</button><button class="btn ghost" type="button" id="jdemo">Preencher com exemplo</button></div></form></details>
    <div class="row" style="margin:18px 0"><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" id="jsim" style="width:auto;min-height:0" ${showSim ? 'checked' : ''}> Incluir trades do pregão simulado</label>
      <button class="btn ghost sm" id="jcsv">Copiar CSV</button></div>
    <div id="jstats"></div>`;
  const form = $('#jf', el);
  const read = () => ({ d: $('#j-d', el).value, hora: $('#j-hora', el).value, c: $('#j-c', el).value, dir: $('#j-dir', el).value, setup: $('#j-setup', el).value.trim() || 'Sem nome', q: TP.parseNum($('#j-q', el).value), e: TP.parseNum($('#j-e', el).value), s: TP.parseNum($('#j-s', el).value), x: TP.parseNum($('#j-x', el).value), fee: TP.parseNum($('#j-fee', el).value) || 0, plan: $('#j-plan', el).value, emo: $('#j-emo', el).value, nota: $('#j-nota', el).value, note: $('#j-note', el).value });
  const preview = () => {
    const t = read(); TP.store.set('jdraft', { ...t, q: $('#j-q', el).value, e: $('#j-e', el).value, s: $('#j-s', el).value, x: $('#j-x', el).value, fee: $('#j-fee', el).value });
    if ([t.q, t.e, t.s, t.x].some(isNaN) || t.e === t.s) { $('#jprev', el).textContent = 'Preencha contratos, entrada, stop e saída para ver o resultado.'; return; }
    const c = calc(t); $('#jprev', el).textContent = `Resultado: ${TP.money(c.pnl, c.cur)} · ${c.r >= 0 ? '+' : ''}${TP.fmt(c.r)}R · ${TP.fmt(c.pts)} pontos`;
  };
  $$('input,select', form).forEach(i => i.addEventListener('input', preview)); preview();
  $('#jdemo', el).onclick = () => { Object.entries({ c: 'MES', dir: 'Compra', setup: 'Pullback VWAP/EMA', q: '6', e: '5053,25', s: '5048,75', x: '5062,00', fee: '9', hora: '10:05', note: 'Esperei o gatilho, não antecipei.' }).forEach(([k, v]) => $('#j-' + k, el).value = v); preview(); };
  form.onsubmit = e => {
    e.preventDefault(); const t = read();
    if ([t.q, t.e, t.s, t.x].some(isNaN) || t.q <= 0 || t.e === t.s) { TP.toast('Preencha contratos, entrada, stop e saída (stop diferente da entrada).'); return; }
    TP.journalAdd(t); TP.addXP(5); TP.toast('Operação registrada · +5 XP');
    ['e', 's', 'x', 'fee', 'note', 'hora'].forEach(k => $('#j-' + k, el).value = ''); preview(); draw();
  };
  $('#jsim', el).onchange = e => { showSim = e.target.checked; TP.store.set('jsim', showSim); draw(); };
  $('#jcsv', el).onclick = async () => {
    const rows = load().map(calc), head = ['data', 'hora', 'contrato', 'direcao', 'setup', 'contratos', 'entrada', 'stop', 'saida', 'custos', 'resultado', 'R', 'plano', 'emocao', 'execucao', 'simulado', 'comentario'];
    const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
    const csv = [head.join(';'), ...rows.map(t => [t.d, t.hora, t.c, t.dir, t.setup, t.q, t.e, t.s, t.x, t.fee, t.pnl.toFixed(2), t.r.toFixed(2), t.plan, t.emo, t.nota, t.sim ? 'sim' : 'não', t.note].map(q).join(';'))].join('\n');
    try { await navigator.clipboard.writeText(csv); TP.toast('CSV copiado. Cole numa planilha.'); } catch { TP.toast('Não foi possível copiar neste navegador.'); }
  };

  const draw = () => {
    const all = load().map(calc), arr = all.filter(t => showSim || !t.sim);
    const box = $('#jstats', el);
    if (!arr.length) { box.innerHTML = '<div class="card">Nenhuma operação ainda. Registre acima ou opere no <a href="#pregao">pregão simulado</a>.</div>'; return; }
    const s = statsOf(arr);
    const group = key => { const m = {}; arr.forEach(t => (m[key(t)] = m[key(t)] || []).push(t)); return Object.entries(m).map(([k, v]) => ({ k, ...statsOf(v) })).sort((a, b) => b.tot - a.tot); };
    const bySetup = group(t => t.setup), byPlan = group(t => t.plan === 'Não' ? 'Fora do plano' : 'Dentro do plano'), byHour = group(t => t.hora ? t.hora.slice(0, 2) + 'h' : 'sem hora'), byEmo = group(t => t.emo ? 'Emoção ' + t.emo : 'Emoção —');
    const tbl = (title, rows) => `<h3>${title}</h3><div class="tbl"><table class="data stack"><thead><tr><th>Grupo</th><th>Trades</th><th>Acerto</th><th>Expectativa</th><th>Total</th></tr></thead><tbody>${rows.map(r => `<tr><td><strong>${esc(r.k)}</strong></td><td>${r.n}</td><td>${TP.pct(r.wr, 0)}</td><td style="color:${r.e < 0 ? 'var(--bad)' : 'inherit'}">${r.e >= 0 ? '+' : ''}${TP.fmt(r.e)}R</td><td style="color:${r.tot < 0 ? 'var(--bad)' : 'inherit'}">${r.tot >= 0 ? '+' : ''}${TP.fmt(r.tot, 1)}R</td></tr>`).join('')}</tbody></table></div>`;
    const worst = bySetup.filter(r => r.n >= 5 && r.e < 0);
    box.innerHTML = `<div class="stats" style="margin-top:0">
      <div><b>${s.n}</b><span class="mute small">operações</span></div>
      <div><b>${TP.pct(s.wr, 0)}</b><span class="mute small">taxa de acerto</span></div>
      <div><b>${TP.fmt(s.aw, 2)} / ${TP.fmt(s.al, 2)}</b><span class="mute small">ganho / perda média (R)</span></div>
      <div><b style="color:${s.e < 0 ? 'var(--bad)' : 'inherit'}">${s.e >= 0 ? '+' : ''}${TP.fmt(s.e)}R</b><span class="mute small">expectativa por trade</span></div>
      <div><b>${s.pf === Infinity ? '∞' : TP.fmt(s.pf)}</b><span class="mute small">profit factor</span></div>
      <div><b>${s.maxRun}</b><span class="mute small">maior sequência de perdas</span></div>
      <div><b>${TP.fmt(s.mdd, 1)}R</b><span class="mute small">drawdown máximo</span></div></div>
      ${s.n < 30 ? `<p class="small mute">Com ${s.n} operações os números ainda são quase puro acaso. Conclusões firmes só a partir de ~100.</p>` : ''}
      ${worst.length ? `<div class="fb no">Atenção: ${worst.map(w => `"${esc(w.k)}" tem expectativa negativa (${TP.fmt(w.e)}R em ${w.n} trades)`).join('; ')}. Considere suspender até novo backtest.</div>` : ''}
      <h3>Curva de capital (em R)</h3><div class="chartbox" style="height:240px"><canvas id="jcv" style="height:100%" aria-label="Curva de capital acumulada em R"></canvas></div>
      <div class="grid g2">${tbl('Por setup', bySetup)}${tbl('Dentro x fora do plano', byPlan)}</div>
      <div class="grid g2">${tbl('Por hora de entrada', byHour.sort((a, b) => a.k.localeCompare(b.k)))}${tbl('Por estado emocional', byEmo.sort((a, b) => a.k.localeCompare(b.k)))}</div>
      <h3>Operações</h3><div class="tbl"><table class="data stack"><thead><tr><th>Data</th><th>Contrato</th><th>Setup</th><th>Entrada → saída</th><th>Resultado</th><th>R</th><th>Plano</th><th></th></tr></thead><tbody>
      ${arr.slice().reverse().slice(0, 200).map(t => `<tr><td>${esc((t.d || '').split('-').reverse().join('/'))} ${esc(t.hora || '')}</td><td>${esc(t.dir)} ${esc(t.q)} ${esc(t.c)}</td><td>${esc(t.setup)}${t.sim ? ' <span class="pill">sim</span>' : ''}</td><td>${TP.fmt(t.e)} → ${TP.fmt(t.x)}</td><td style="color:${t.pnl < 0 ? 'var(--bad)' : 'inherit'}">${TP.money(t.pnl, t.cur)}</td><td>${t.r >= 0 ? '+' : ''}${TP.fmt(t.r)}</td><td>${esc(t.plan)}</td><td><button class="btn ghost sm" data-del="${t.id}" aria-label="Apagar operação">Apagar</button></td></tr>`).join('')}
      </tbody></table></div>`;
    const curve = []; let acc = 0; arr.forEach(t => { acc += t.r; curve.push(acc); });
    TP.canvas($('#jcv', box), (c, w, h) => {
      const lo = Math.min(0, ...curve), hi = Math.max(0, ...curve) || 1, L = 8, R = 50, T = 10, B = 16, X = i => L + (w - L - R) * i / Math.max(1, curve.length), Y = v => T + (h - T - B) * (hi - v) / ((hi - lo) || 1);
      c.strokeStyle = TP.css('--line'); c.beginPath(); c.moveTo(L, Y(0)); c.lineTo(w - R, Y(0)); c.stroke();
      c.fillStyle = TP.css('--mute'); c.fillText('0R', w - R + 6, Y(0) + 4); c.fillText(TP.fmt(curve[curve.length - 1], 1) + 'R', w - R + 6, Y(curve[curve.length - 1]) + 4);
      c.strokeStyle = TP.css('--ink'); c.lineWidth = 2; c.beginPath(); c.moveTo(X(0), Y(0)); curve.forEach((v, i) => c.lineTo(X(i + 1), Y(v))); c.stroke();
    });
    $$('[data-del]', box).forEach(b => b.onclick = () => { if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Confirmar'; return; } TP.store.set(KEY, load().filter(t => String(t.id) !== b.dataset.del)); draw(); });
  };
  draw();
} };
})();
