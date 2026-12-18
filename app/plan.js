// Construtor do plano de trading (Apêndice C) com checagem automática e envio para o Monte Carlo.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;
const F = [
  ['Mercado e conta', [
    ['contrato', 'Contrato(s)', 'MES'], ['plataforma', 'Plataforma', ''], ['mesa', 'Mesa e tipo de conta', ''],
    ['meta', 'Meta de lucro', '3000', 'n'], ['dd', 'Drawdown máximo', '2000', 'n'], ['ddtipo', 'Tipo de drawdown', 'Trailing EOD', ['Trailing EOD', 'Trailing intradiário', 'Estático']],
    ['perda', 'Limite de perda diária da mesa (0 = não tem)', '1000', 'n'], ['consist', 'Regra de consistência % (0 = não tem)', '0', 'n'],
    ['noticias', 'Regra de notícias', 'Zerado 2 min antes e depois'], ['maxc', 'Máximo de contratos', '50', 'n']]],
  ['Horário', [['ini', 'Começo da janela (Brasília)', '10:30', 'time'], ['fim', 'Fim da janela (Brasília)', '12:30', 'time'], ['nao', 'Não opero', 'Almoço de NY, 10 min antes/depois de notícias, dias de FOMC após 15:45']]],
  ['Setup A', [['a_nome', 'Nome', 'Pullback na VWAP/EMA 20'], ['a_ctx', 'Contexto', 'Estrutura de alta no 5 min, preço acima da VWAP inclinada', 't'], ['a_loc', 'Local/nível', 'Recuo até VWAP ou EMA 20', 't'], ['a_gat', 'Gatilho', 'Candle de rejeição; entrada acima da máxima dele', 't'],
    ['a_stop', 'Stop', '2 ticks abaixo do fundo do recuo, máx. 1,5 ATR', 't'], ['a_alvo', 'Alvo', 'Topo anterior', 't'], ['a_nao', 'Não operar se', '3+ pullbacks na mesma tendência; almoço; notícia em 10 min', 't'],
    ['a_n', 'Trades testados', '', 'n'], ['a_wr', 'Taxa de acerto %', '', 'n'], ['a_pay', 'Payoff', '', 'n']]],
  ['Setup B (opcional)', [['b_nome', 'Nome', ''], ['b_ctx', 'Contexto', '', 't'], ['b_gat', 'Gatilho', '', 't'], ['b_stop', 'Stop', '', 't'], ['b_alvo', 'Alvo', '', 't'], ['b_n', 'Trades testados', '', 'n'], ['b_wr', 'Taxa de acerto %', '', 'n'], ['b_pay', 'Payoff', '', 'n']]],
  ['Risco', [['risco', 'Risco-base por trade', '200', 'n'], ['defesa', 'Entro em modo defesa após perder (% do drawdown)', '40', 'n'], ['sdia', 'Meu stop diário pessoal', '400', 'n'], ['sganho', 'Meu stop de ganho diário', '600', 'n'],
    ['maxt', 'Máximo de trades por dia', '3', 'n'], ['p1', 'Pausa após 1 stop (min)', '5', 'n'], ['p2', 'Pausa após 2 stops seguidos (min)', '30', 'n']]],
  ['Rotina', [['pre', 'Pré-mercado', 'Calendário, níveis, hipóteses, conta e modo de risco, checagem pessoal', 't'], ['pos', 'Pós-mercado', 'Diário com prints, nota de processo, uma lição', 't'], ['rev', 'Revisão semanal', 'Sábado: estatísticas por setup e horário; mudar no máximo uma coisa', 't']]],
  ['Protocolo de tilt', [['sinais', 'Sinais que percebo em mim', '', 't'], ['acoes', 'O que faço, passo a passo', 'Tiro a mão do mouse; deixo o bracket trabalhar ou zero; levanto por 10 minutos', 't']]],
  ['Regras sobre o plano', [['mudar', 'Só altero o plano em', 'Sábado, nunca durante o pregão'], ['amostra', 'Amostra mínima antes de mudar uma regra', '50', 'n'], ['quebra', 'Se eu quebrar uma regra', 'Zero a posição, encerro o dia e escrevo no diário o que aconteceu', 't']]]
];

TP.views.plano = { title: 'Meu plano', render(el) {
  const P = { ...Object.fromEntries(F.flatMap(s => s[1].map(f => [f[0], f[2]]))), ...TP.store.get('plan', {}) };
  const input = ([k, lab, , t]) => Array.isArray(t)
    ? `<div><label for="pl-${k}">${lab}</label><select id="pl-${k}" data-k="${k}">${t.map(o => `<option${o === P[k] ? ' selected' : ''}>${o}</option>`).join('')}</select></div>`
    : t === 't' ? `<div style="grid-column:1/-1"><label for="pl-${k}">${lab}</label><textarea id="pl-${k}" data-k="${k}" rows="2" style="min-height:64px;font-family:var(--b);font-size:16px">${esc(P[k])}</textarea></div>`
    : `<div><label for="pl-${k}">${lab}</label><input id="pl-${k}" data-k="${k}" ${t === 'n' ? 'inputmode="decimal"' : t === 'time' ? 'type="time"' : ''} value="${esc(P[k])}"></div>`;
  el.innerHTML = `<h1 style="margin-top:28px">Meu plano de trading</h1>
    <p class="mute" style="max-width:46em">O plano responde a tudo <em>antes</em> do pregão, para que durante ele você só execute (aula 2.8). Preencha com os números do seu backtest. Tudo é salvo automaticamente neste navegador. A checagem ao lado aponta incoerências.</p>
    <div class="lesson" style="grid-template-columns:minmax(0,1fr) 340px;margin-top:10px">
      <div>${F.map(([t, fs]) => `<h2 style="font-size:28px">${t}</h2><div class="formgrid">${fs.map(input).join('')}</div>`).join('')}</div>
      <aside class="toc" style="display:block"><div class="panel" id="plchk"></div></aside>
    </div>`;
  const n = k => TP.parseNum(P[k]);
  const check = () => {
    const issues = [], oks = [];
    const dd = n('dd'), risco = n('risco'), meta = n('meta'), perda = n('perda'), cons = n('consist'), sdia = n('sdia'), sg = n('sganho');
    const lives = dd / risco;
    if (!(lives > 0)) issues.push('Preencha drawdown e risco-base.');
    else if (lives < 8) issues.push(`Risco-base de ${TP.fmt0(risco)} dá só ${TP.fmt(lives, 1)} vidas no drawdown. O curso recomenda 8 no mínimo (10 a 15 para iniciante).`);
    else oks.push(`${TP.fmt(lives, 1)} vidas no drawdown (${TP.fmt(risco / dd * 100, 1)}% por trade).`);
    if (perda > 0 && sdia >= perda) issues.push('Seu stop diário pessoal deve ser MENOR que o limite diário da mesa.');
    else if (sdia > 0) oks.push(`Stop diário pessoal = ${TP.fmt(sdia / risco, 1)}R.`);
    if (cons > 0 && meta > 0) { const lim = meta * cons / 100; if (!(sg > 0) || sg > lim) issues.push(`Com consistência de ${cons}% e meta de ${TP.fmt0(meta)}, nenhum dia deveria passar de ${TP.fmt0(lim)}. Ajuste o stop de ganho.`); else oks.push('Stop de ganho compatível com a regra de consistência.'); }
    [['a', 'Setup A'], ['b', 'Setup B']].forEach(([s, nm]) => {
      const N = n(s + '_n'), wr = n(s + '_wr') / 100, pay = n(s + '_pay'); if (!P[s + '_nome']) return;
      if (!(wr > 0 && pay > 0)) { issues.push(`${nm}: preencha taxa de acerto e payoff do seu backtest.`); return; }
      const e = wr * pay - (1 - wr);
      if (e <= 0) issues.push(`${nm}: expectativa ${TP.fmt(e)}R. Com esses números, não opere este setup.`);
      else oks.push(`${nm}: expectativa +${TP.fmt(e)}R por trade (${TP.money(e * risco)} com seu risco).`);
      if (!(N >= 100)) issues.push(`${nm}: ${N > 0 ? N : 'nenhum'} trade(s) testado(s). Meta do curso: 100+.`);
    });
    const [h1, m1] = (P.ini || '').split(':').map(Number), [h2, m2] = (P.fim || '').split(':').map(Number), mins = (h2 * 60 + m2) - (h1 * 60 + m1);
    if (mins > 0 && mins > 180) issues.push(`Janela de ${TP.fmt(mins / 60, 1)}h: longa demais para manter o foco. Sugestão: 1h30 a 2h30.`);
    else if (mins > 0) oks.push(`Janela de ${TP.fmt(mins / 60, 1)}h por dia.`);
    if (n('maxt') > 5) issues.push('Mais de 5 trades por dia abre espaço para overtrading.');
    const all = F.flatMap(s => s[1]).filter(f => !f[0].startsWith('b_')), filled = all.filter(f => String(P[f[0]] ?? '').trim()).length;
    const wrA = n('a_wr'), payA = n('a_pay');
    $('#plchk', el).innerHTML = `<h3 style="margin:0">Checagem do plano</h3>
      <div><div class="row small" style="justify-content:space-between"><span>Preenchido</span><span>${Math.round(filled / all.length * 100)}%</span></div><div class="pbar"><span style="width:${filled / all.length * 100}%"></span></div></div>
      ${issues.map(i => `<div class="fb no" style="margin:0">${esc(i)}</div>`).join('')}${oks.map(i => `<div class="fb ok" style="margin:0">${esc(i)}</div>`).join('')}
      <button class="btn acc" id="plmc" ${wrA > 0 && payA > 0 ? '' : 'disabled'}>Simular este plano no Monte Carlo</button>
      <button class="btn ghost" id="plcp">Copiar plano em texto</button>`;
    $('#plmc', el).onclick = () => {
      TP.store.set('lab-mc', { wr: wrA, rr: payA, risk: risco, meta, dd, type: P.ddtipo === 'Estático' ? 'estatico' : 'eod', daily: perda || 0, perDay: n('maxt') || 3, days: 60, cost: 0, lock: true });
      TP.store.set('labtab', 'mc'); location.hash = 'laboratorio';
    };
    $('#plcp', el).onclick = async () => {
      const txt = 'PLANO DE TRADING\n' + F.map(([t, fs]) => '\n' + t.toUpperCase() + '\n' + fs.filter(f => String(P[f[0]] ?? '').trim()).map(f => `- ${f[1]}: ${P[f[0]]}`).join('\n')).join('\n');
      try { await navigator.clipboard.writeText(txt); TP.toast('Plano copiado.'); } catch { TP.toast('Não foi possível copiar neste navegador.'); }
    };
  };
  $$('[data-k]', el).forEach(i => i.addEventListener('input', () => { P[i.dataset.k] = i.value; TP.store.set('plan', P); check(); }));
  check();
} };
})();
