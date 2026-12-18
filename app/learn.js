// Telas de estudo: início, aulas, exercícios, treino rápido, flashcards e prova final.
(() => {
const TP = window.TP, { esc, $, $$ } = TP;

const levelStats = lv => {
  const ls = TP.lessons.filter(l => l.part === lv && l.kind === 'lesson');
  const read = ls.filter(l => TP.prog.read[l.id]).length;
  const qs = TP.Q[lv] || [], ok = qs.filter(q => TP.prog.qa[q.id] === 1).length;
  const pct = (ls.length ? read / ls.length : 0) * .5 + (qs.length ? ok / qs.length : 0) * .5;
  return { read, total: ls.length, ok, qn: qs.length, pct };
};
TP.levelStats = levelStats;
const nextLesson = () => TP.lessons.find(l => (l.kind === 'lesson') && !TP.prog.read[l.id] && l.part >= 1 && l.part <= 3) || TP.lessons.find(l => !TP.prog.read[l.id]);

// ---------------- MISSÕES E CONQUISTAS ----------------
const missions = () => {
  const d = TP.prog.day && TP.prog.day.d === TP.today() ? TP.prog.day : {}, qd = d.quest || 0;
  const M = [['Estudar 1 aula', d.aulas || 0, 1, '#aulas'], ['Acertar 10 cálculos no treino', d.calc || 0, 10, '#treino'], ['Revisar 15 flashcards', d.cards || 0, 15, '#flashcards'], ['Operar 1 dia no pregão simulado', d.sim || 0, 1, '#pregao'], ['Acertar 5 questões', qd, 5, '#exercicios']];
  const done = M.filter(m => m[1] >= m[2]).length;
  return `<h2>Missões de hoje <span class="mute" style="font-size:20px">${done} de ${M.length}</span></h2>
  <div class="bars card">${M.map(([t, v, g, h]) => `<div class="r" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr) 64px"><a href="${h}" style="color:var(--ink);font-weight:600">${v >= g ? '✓ ' : ''}${t}</a><div class="t"><span class="${v >= g ? '' : 'a'}" style="width:${Math.min(100, v / g * 100)}%"></span></div><span>${Math.min(v, g)}/${g}</span></div>`).join('')}</div>`;
};
const badges = lv => {
  const p = TP.prog, sim = TP.store.get('sim', null), cards = TP.store.get('cards', {}), jn = TP.store.get('journal', []).length;
  const B = [
    ['Primeiro passo', 'Estudar a primeira aula', Object.keys(p.read).length >= 1],
    ['Fundamentos', 'Nível 1 com 85% ou mais', lv[0].pct >= .85],
    ['Intermediário', 'Nível 2 com 80% ou mais', lv[1].pct >= .8],
    ['Avançado', 'Nível 3 com 80% ou mais', lv[2].pct >= .8],
    ['Calculadora humana', '100 cálculos certos no treino', p.drillsOk >= 100],
    ['Sequência de ferro', '15 acertos seguidos no treino', TP.store.get('drillBest', 0) >= 15],
    ['Vocabulário', '30 flashcards na caixa 4 ou mais', Object.values(cards).filter(b => b >= 4).length >= 30],
    ['Diário em dia', '20 operações no diário', jn >= 20],
    ['Leitor de mercado', 'Acertar 10 leituras do tipo de dia', (sim?.stats?.guessOk || 0) >= 10],
    ['Aprovado no simulador', 'Passar numa avaliação do pregão simulado', (sim?.stats?.passes || 0) >= 1],
    ['Consistente', 'Passar em 2 avaliações simuladas', (sim?.stats?.passes || 0) >= 2],
    ['Pronto para a mesa', 'Nota de 80% ou mais na prova final', (p.exam?.best || 0) >= 80]
  ];
  const got = B.filter(b => b[2]).length;
  return `<h2>Conquistas <span class="mute" style="font-size:20px">${got} de ${B.length}</span></h2>
  <div class="grid g4">${B.map(([t, d, ok]) => `<div class="card" style="${ok ? 'background:var(--acc);color:var(--on-acc)' : ''}"><strong style="font-family:var(--h);font-size:21px;display:block;line-height:1.1">${t}</strong><span class="small" style="${ok ? '' : 'color:var(--mute)'}">${ok ? 'Conquistado · ' : ''}${d}</span></div>`).join('')}</div>`;
};

// ---------------- INÍCIO ----------------
TP.views.inicio = { title: 'Início', render(el) {
  const p = TP.prog, rk = TP.rank(p.xp), nx = nextLesson();
  const lv = [1, 2, 3].map(levelStats);
  const totalLessons = TP.lessons.filter(l => l.kind === 'lesson' && l.part >= 1 && l.part <= 3).length;
  const readN = lv.reduce((a, b) => a + b.read, 0), okN = lv.reduce((a, b) => a + b.ok, 0), qN = lv.reduce((a, b) => a + b.qn, 0);
  const ex = p.exam;
  const step = lv[0].pct < .85 ? 'Conclua o Nível 1: leia as aulas e acerte as questões.' : lv[1].pct < .8 ? 'Avance no Nível 2: estrutura, setups e a matemática do trading.' : lv[2].pct < .8 ? 'Domine o Nível 3: engenharia de risco para passar na avaliação.' : (!ex || ex.best < 80) ? 'Faça a prova final e tire 80% ou mais.' : 'Pratique no simulador de pregão até passar duas avaliações seguidas.';
  el.innerHTML = `
  <section class="hero">
    <div class="l">
      <p class="mute" style="margin:0 0 8px;font-weight:600">${esc(rk.name)}${rk.next ? ' · faltam ' + TP.fmt0(rk.next[0] - p.xp) + ' XP para ' + esc(rk.next[1]) : ''}</p>
      <h1>Do zero ao trader financiado</h1>
      <p style="font-size:18px;max-width:34em">Aulas, exercícios com correção na hora, treino de cálculo sem fim, um pregão simulado com as regras de uma avaliação e um laboratório de risco. Tudo o que você fizer fica salvo neste navegador.</p>
      <p style="font-weight:600;margin:6px 0 18px">Próximo passo: ${esc(step)}</p>
      <div class="row">
        ${nx ? `<a class="btn acc" href="#${nx.id}">Continuar: ${esc(nx.title.replace(/^\d\.\d+\s*/, ''))}</a>` : ''}
        <a class="btn ghost" href="#treino">Treino rápido</a>
      </div>
    </div>
    <div class="r" aria-label="Progresso por nível">
      ${lv.map((s, i) => `<div class="lvlbar"><b><span>Nível ${i + 1}</span><span>${Math.round(s.pct * 100)}%</span></b>
        <div class="t"><span style="width:${Math.round(s.pct * 100)}%"></span></div>
        <small>${s.read} de ${s.total} aulas · ${s.ok} de ${s.qn} questões certas</small></div>`).join('')}
    </div>
  </section>
  <div class="stats">
    <div><b>${TP.fmt0(p.xp)}</b><span class="mute small">XP acumulado</span></div>
    <div><b>${p.streak.n || 0}</b><span class="mute small">dias seguidos estudando</span></div>
    <div><b>${readN}/${totalLessons}</b><span class="mute small">aulas estudadas</span></div>
    <div><b>${okN}/${qN}</b><span class="mute small">questões acertadas</span></div>
    <div><b>${TP.fmt0(p.drillsOk)}</b><span class="mute small">cálculos certos no treino</span></div>
    <div><b>${ex ? ex.best + '%' : '—'}</b><span class="mute small">melhor nota na prova</span></div>
  </div>
  ${missions()}
  <h2>O que você pode fazer aqui</h2>
  <div class="mods">
    ${[['aulas', 'Aulas', 'O curso inteiro em 3 níveis, com teste rápido no fim de cada aula.'],
       ['exercicios', 'Exercícios', `${qN} questões com correção e explicação imediatas.`],
       ['treino', 'Treino rápido', 'Cálculos gerados na hora, sem fim: resultado, tamanho de posição, R, expectativa, drawdown.'],
       ['pregao', 'Pregão simulado', 'Opere dias de mercado gerados, candle a candle, numa conta de avaliação com regras reais.'],
       ['laboratorio', 'Laboratório de risco', 'Calculadora de posição, visualizador de drawdown e simulador de Monte Carlo.'],
       ['flashcards', 'Flashcards', `${TP.glossary.length} termos do glossário com repetição espaçada.`],
       ['diario', 'Diário de trades', 'Registre suas operações e veja expectativa, profit factor e resultados por setup.'],
       ['plano', 'Meu plano', 'Monte seu plano de trading com checagem automática e simule-o no Monte Carlo.'],
       ['prova', 'Prova final', '25 questões, 90 minutos, nota mínima de 80%.']]
      .map(([h, t, d]) => `<a class="mod" href="#${h}"><h3>${t}</h3><span class="mute">${d}</span></a>`).join('')}
  </div>
  ${badges(lv)}
  <h2>Como progredir</h2>
  <div class="bars card">
    ${[['Nível 1 → 2', 'Acertar 85% do Nível 1 e fazer 20 operações registradas no simulador'],
       ['Nível 2 → 3', 'Acertar 80% do Nível 2, ter um plano escrito e 100+ operações de backtest com expectativa positiva'],
       ['Nível 3 → real', 'Acertar 80% do Nível 3, passar na prova final e ter 2 meses de simulador seguindo o plano']]
      .map(([a, b], i) => `<div class="r" style="grid-template-columns:120px minmax(0,1fr)"><strong>${a}</strong><span>${b} <span class="pill ${lv[i].pct >= (i ? .8 : .85) ? 'a' : ''}">${lv[i].pct >= (i ? .8 : .85) ? 'atingido' : Math.round(lv[i].pct * 100) + '%'}</span></span></div>`).join('')}
  </div>
  <details class="card" style="margin-top:28px"><summary style="cursor:pointer;font-weight:700;min-height:44px;display:flex;align-items:center">Backup do progresso</summary>
    <p class="small">Seu progresso fica só neste navegador. Para levar a outro aparelho, copie o backup e cole no outro.</p>
    <div class="row"><button class="btn sm" id="bkcopy">Copiar backup</button></div>
    <label for="bktxt" style="margin-top:12px">Colar um backup para restaurar</label><textarea id="bktxt" rows="3" placeholder='{"mesaescola:prog": ...}'></textarea>
    <button class="btn ghost sm" id="bkload" style="margin-top:8px">Restaurar backup</button></details>
  <p class="small mute" style="margin-top:20px">Material educacional, não é recomendação de investimento. Seu progresso fica salvo só neste navegador. <button class="btn ghost sm" id="reset">Apagar meu progresso</button></p>`;
  $('#bkcopy', el).onclick = async () => {
    const o = {}; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('mesaescola:')) o[k] = localStorage.getItem(k); } } catch {}
    try { await navigator.clipboard.writeText(JSON.stringify(o)); TP.toast('Backup copiado. Guarde-o num lugar seguro.'); } catch { $('#bktxt', el).value = JSON.stringify(o); TP.toast('Não deu para copiar: o backup está na caixa abaixo.'); }
  };
  $('#bkload', el).onclick = () => {
    try { const o = JSON.parse($('#bktxt', el).value); const ks = Object.keys(o).filter(k => k.startsWith('mesaescola:')); if (!ks.length) throw 0;
      ks.forEach(k => localStorage.setItem(k, o[k])); TP.prog = TP.store.get('prog', TP.prog); TP.save(); TP.toast('Backup restaurado.'); TP.go(); }
    catch { TP.toast('Backup inválido.'); }
  };
  $('#reset', el).onclick = () => {
    const b = $('#reset', el);
    if (b.dataset.c) { TP.store.del('prog'); TP.prog = { xp: 0, read: {}, qa: {}, drills: 0, drillsOk: 0, streak: { last: '', n: 0 }, exam: null }; TP.save(); TP.go(); }
    else { b.dataset.c = 1; b.textContent = 'Clique de novo para confirmar'; }
  };
} };

// Termos do glossário viram links que mostram a definição (primeira ocorrência por aula).
TP.glossify = root => {
  if (!root || !TP.glossary.length) return;
  if (!TP._gl) TP._gl = TP.glossary.map(g => ({ k: g.t.split(' (')[0].trim(), d: g.d })).filter(g => g.k.length >= 3 && !g.k.includes('/'))
    .map(g => ({ ...g, re: new RegExp('(^|[^\\p{L}\\d])(' + g.k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?=$|[^\\p{L}\\d])', /^[A-Z]{2,}$/.test(g.k) ? 'u' : 'iu') }));
  const used = new Set(), walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('h1,h2,h3,h4,pre,code,a,button,th,.widget,.q,abbr,label') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const n of nodes) {
    for (const g of TP._gl) {
      if (used.has(g.k)) continue;
      const m = n.nodeValue.match(g.re); if (!m) continue;
      used.add(g.k);
      const i = m.index + m[1].length, after = n.splitText(i); after.splitText(m[2].length);
      const ab = document.createElement('button'); ab.type = 'button'; ab.className = 'gl'; ab.textContent = after.nodeValue; ab.dataset.d = g.d; ab.dataset.k = g.k;
      after.replaceWith(ab); break;
    }
  }
  root.addEventListener('click', e => { const b = e.target.closest('.gl'); if (b) TP.toast(b.dataset.k + ': ' + b.dataset.d.replace(/\*\*/g, ''), 5000); });
};

// ---------------- AULAS ----------------
const toc = cur => TP.parts.map(p => `<h4>${esc(p.name)}</h4>` + p.lessons.map(l =>
  `<a href="#${l.id}" class="${l.id === cur ? 'on' : ''} ${TP.prog.read[l.id] ? 'done' : ''}"><span class="ck"></span><span>${esc(l.title)}</span></a>`).join('')).join('');
const tocSelect = cur => `<select class="tocsel" id="tocsel" aria-label="Ir para a aula">${TP.parts.map(p => `<optgroup label="${esc(p.name)}">${p.lessons.map(l => `<option value="${l.id}"${l.id === cur ? ' selected' : ''}>${TP.prog.read[l.id] ? '✓ ' : ''}${esc(l.title)}</option>`).join('')}</optgroup>`).join('')}</select>`;

const CTA = {
  '1.4': ['laboratorio', 'Veja os três tipos de drawdown se movendo no laboratório'],
  '1.5': ['treino', 'Treine cálculos de resultado com contratos sorteados'],
  '1.8': ['pregao', 'Leia candles de verdade no pregão simulado'],
  '1.10': ['laboratorio', 'Use a calculadora de tamanho de posição'],
  '2.5': ['pregao', 'Treine identificar o tipo de dia no pregão simulado'],
  '2.6': ['pregao', 'Pratique os setups no pregão simulado'],
  '2.7': ['laboratorio', 'Calcule expectativa e sequências de perdas no laboratório'],
  '2.10': ['diario', 'Abra o seu diário de trades'],
  '2.8': ['plano', 'Escreva o seu plano de trading (com verificação automática)'],
  '2.9': ['pregao', 'Faça replay no pregão simulado: 78 candles por dia, com setups e coach'],
  '1.12': ['pregao', 'Comece a praticar no pregão simulado deste app'],
  '3.4': ['laboratorio', 'Teste o dimensionamento no simulador de Monte Carlo'],
  '3.5': ['laboratorio', 'Rode o simulador de Monte Carlo agora']
};

const tools = () => {
  const ls = TP.lessons.filter(l => TP.widgets?.[l.sec]);
  return `<h2>Todas as ferramentas interativas</h2><p class="mute">${ls.length} ferramentas espalhadas pelas aulas. Cada uma abre na aula correspondente.</p>
    <div class="tbl"><table class="data stack"><thead><tr><th>Aula</th><th>Ferramenta</th></tr></thead><tbody>${ls.map(l => `<tr><td>${esc(l.sec)}</td><td><a href="#${l.id}" style="color:var(--ink);font-weight:600">${esc(TP.widgets[l.sec][0])}</a> <span class="small mute">${esc(TP.widgets[l.sec][1])}</span></td></tr>`).join('')}</tbody></table></div>`;
};
TP.views.aulas = { title: 'Aulas', render(el) {
  el.innerHTML = `<h1 style="margin-top:28px">Aulas</h1><p class="mute">Leia em ordem. Cada aula termina com um teste rápido; marque como estudada para avançar a barra do nível.</p>` +
    TP.parts.map(p => { const s = p.id >= 1 && p.id <= 3 ? levelStats(p.id) : null;
      return `<h2>${esc(p.name)}</h2>${s ? `<div class="pbar" style="max-width:420px"><span style="width:${Math.round(s.pct * 100)}%"></span></div><p class="small mute">${s.read}/${s.total} aulas · ${s.ok}/${s.qn} questões</p>` : ''}
      <div class="mods">${p.lessons.map(l => `<a class="mod" href="#${l.id}"><span class="pill ${TP.prog.read[l.id] ? 'a' : ''}">${TP.prog.read[l.id] ? 'estudada' : l.kind === 'ex' ? 'exercícios' : l.kind === 'gab' ? 'gabarito' : 'aula'}</span><h3 style="margin-top:8px;font-size:21px">${esc(l.title)}</h3>${TP.widgets?.[l.sec] ? `<span class="small" style="color:var(--acc);font-weight:700">◆ ${esc(TP.widgets[l.sec][0])}</span>` : ''}</a>`).join('')}</div>`; }).join('') + tools();
} };

TP.lessonView = (el, id) => {
  const i = TP.lessons.findIndex(l => l.id === id), l = TP.lessons[i];
  if (!l) { el.innerHTML = '<p>Aula não encontrada.</p>'; return; }
  const part = TP.parts.find(p => p.id === l.part), prev = TP.lessons[i - 1], next = TP.lessons[i + 1];
  const qs = l.sec ? TP.Qall.filter(q => q.s === l.sec) : [];
  const isFirst = part.lessons[0] === l && part.intro.trim();
  let body = (isFirst ? TP.md(part.intro) : '') + `<h2>${esc(l.title)}</h2>`;
  if (l.kind === 'gab') body += `<div class="reveal" id="rev"><p>Responda os exercícios antes de ver o gabarito.</p><button class="btn" id="revb">Mostrar gabarito</button></div><div id="gab" hidden>${TP.md(l.body)}</div>`;
  else body += TP.md(l.body);
  const lv = l.part;
  const extra = [];
  if (l.kind === 'ex' && TP.Q[lv]) extra.push(`<div class="card" style="margin:20px 0"><h3 style="margin-top:0">Versão interativa</h3><p>Estas questões, e outras, com correção automática e explicação: ${TP.Q[lv].length} questões do Nível ${lv}.</p><a class="btn acc" href="#exercicios" data-lv="${lv}">Fazer os exercícios do Nível ${lv}</a></div>`);
  if (/Glossário/.test(l.title)) extra.push(`<div class="card" style="margin:20px 0"><p style="margin-top:0">Decore o glossário com repetição espaçada.</p><a class="btn acc" href="#flashcards">Abrir flashcards</a></div>`);
  if (l.kind === 'exam') extra.push(`<div class="card" style="margin:20px 0"><p style="margin-top:0">Faça a prova cronometrada com correção automática.</p><a class="btn acc" href="#prova">Fazer a prova final</a></div>`);
  if (/Modelo de plano/.test(l.title) || l.sec === '2.8') extra.push(`<div class="card" style="margin:20px 0"><p style="margin-top:0">Monte o seu plano no app, com checagem automática de coerência.</p><a class="btn acc" href="#plano">Abrir meu plano</a></div>`);
  if (/Modelo de diário/.test(l.title)) extra.push(`<div class="card" style="margin:20px 0"><p style="margin-top:0">O diário já está pronto no app.</p><a class="btn acc" href="#diario">Abrir o diário</a></div>`);
  if (CTA[l.sec] && !TP.widgets?.[l.sec]) extra.push(`<p><a class="btn ghost" href="#${CTA[l.sec][0]}">${CTA[l.sec][1]} →</a></p>`);
  el.innerHTML = `<div class="lesson"><aside class="toc" aria-label="Aulas">${toc(id)}</aside><div>
    ${tocSelect(id)}
    <p class="small mute" style="margin:18px 0 0;font-weight:600">${esc(part.name)}</p>
    <article class="md">${body}${extra.join('')}
      <div id="wslot"></div>
      ${qs.length ? `<h3>Teste rápido</h3><div id="quick"></div>` : ''}
    </article>
    <div class="lnav">
      ${prev ? `<a class="btn ghost" href="#${prev.id}">← Anterior</a>` : '<span></span>'}
      <button class="btn ${TP.prog.read[id] ? 'ghost' : 'acc'}" id="mark">${TP.prog.read[id] ? 'Estudada ✓ (desmarcar)' : 'Marcar como estudada'}</button>
      ${next ? `<a class="btn" href="#${next.id}">Próxima →</a>` : '<span></span>'}
    </div></div></div>`;
  if (l.kind === 'lesson') TP.mountWidget?.($('#wslot', el), l.sec);
  TP.glossify($('article.md', el));
  const ck = TP.store.get('checks', {});
  $$('article ul.task input', el).forEach((c, k) => { const key = id + ':' + k; if (key in ck) c.checked = ck[key]; c.onchange = () => { ck[key] = c.checked; TP.store.set('checks', ck); }; });
  const quick = $('#quick', el);
  if (quick) qs.forEach(q => quick.appendChild(TP.question(q)));
  $('#tocsel', el).onchange = e => location.hash = e.target.value;
  $$('a[data-lv]', el).forEach(a => a.onclick = () => TP.store.set('exlv', +a.dataset.lv));
  const rb = $('#revb', el); if (rb) rb.onclick = () => { $('#rev', el).hidden = true; $('#gab', el).hidden = false; };
  $('#mark', el).onclick = () => {
    if (TP.prog.read[id]) { delete TP.prog.read[id]; TP.save(); }
    else { TP.prog.read[id] = 1; TP.addXP(20); TP.bump('aulas'); TP.toast('+20 XP · aula estudada'); if (next) { location.hash = next.id; return; } }
    TP.lessonView(el, id);
  };
};

// ---------------- EXERCÍCIOS ----------------
TP.views.exercicios = { title: 'Exercícios', render(el) {
  let lv = TP.store.get('exlv', 1), filt = TP.store.get('exfilt', 'all');
  const draw = () => {
    const rev = lv === 'rev';
    const qs = rev ? TP.Qall : TP.Q[lv], ok = qs.filter(q => TP.prog.qa[q.id] === 1).length, bad = qs.filter(q => TP.prog.qa[q.id] === 0).length;
    const list = rev ? [...TP.shuffle(qs.filter(q => TP.prog.qa[q.id] === 0)), ...TP.shuffle(qs.filter(q => TP.prog.qa[q.id] == null))].slice(0, 12)
      : qs.filter(q => filt === 'all' || (filt === 'todo' ? TP.prog.qa[q.id] !== 1 : TP.prog.qa[q.id] === 0));
    el.innerHTML = `<h1 style="margin-top:28px">Exercícios</h1>
      <p class="mute">Questões de cálculo aceitam números como <code>1.300</code>, <code>1300</code> ou <code>65,5</code>. Negativos com sinal de menos.</p>
      <div class="tabs" role="group" aria-label="Nível">${[1, 2, 3].map(n => `<button aria-pressed="${n === lv}" data-lv="${n}">Nível ${n}</button>`).join('')}<button aria-pressed="${rev}" data-lv="rev">Revisão inteligente</button></div>
      ${rev ? '<p class="card" style="margin:0 0 12px">12 questões dos três níveis: primeiro as que você errou, depois as que ainda não fez. Volte aqui todo dia.</p>' : ''}
      <div class="grid g3" style="align-items:end">
        <div><div class="score">${ok}<span style="font-size:28px">/${qs.length}</span></div><span class="mute small">${rev ? 'certas no total' : `certas no Nível ${lv} · meta ${lv === 1 ? '85' : '80'}%`}</span>
        <div class="pbar" style="margin-top:8px"><span style="width:${ok / qs.length * 100}%"></span></div></div>
        <div class="tabs" role="group" aria-label="Filtro" ${rev ? 'hidden' : ''}>${[['all', 'Todas'], ['todo', 'Ainda não acertei'], ['wrong', `Errei (${bad})`]].map(([k, t]) => `<button aria-pressed="${k === filt}" data-f="${k}">${t}</button>`).join('')}</div>
      </div>
      <div id="qs"></div>${list.length ? '' : '<p class="card">Nada aqui. Escolha outro filtro.</p>'}
      <p><button class="btn ghost" id="mix">Embaralhar a ordem</button></p>`;
    const box = $('#qs', el);
    list.forEach(q => box.appendChild(TP.question(q, { onAnswer: () => { const o = qs.filter(x => TP.prog.qa[x.id] === 1).length; $('.score', el).firstChild.textContent = o; } })));
    $$('[data-lv]', el).forEach(b => b.onclick = () => { lv = b.dataset.lv === 'rev' ? 'rev' : +b.dataset.lv; TP.store.set('exlv', lv); draw(); });
    $$('[data-f]', el).forEach(b => b.onclick = () => { filt = b.dataset.f; TP.store.set('exfilt', filt); draw(); });
    $('#mix', el).onclick = () => { box.innerHTML = ''; TP.shuffle(list).forEach(q => box.appendChild(TP.question(q))); };
  };
  draw();
} };

// ---------------- TREINO RÁPIDO ----------------
TP.views.treino = { title: 'Treino rápido', render(el) {
  const keys = Object.keys(TP.drills);
  let on = TP.store.get('drillsOn', keys).filter(k => keys.includes(k)); if (!on.length) on = keys;
  let ses = { n: 0, ok: 0, seq: 0, best: TP.store.get('drillBest', 0) };
  el.innerHTML = `<h1 style="margin-top:28px">Treino rápido</h1>
    <p class="mute">Cada exercício é sorteado na hora, com números novos. Repetição é o que transforma fórmula em reflexo. Use a tecla Enter para conferir e para ir ao próximo.</p>
    <div class="tabs" role="group" aria-label="Tipos de exercício">${keys.map(k => `<button aria-pressed="${on.includes(k)}" data-k="${k}">${TP.drills[k].name}</button>`).join('')}</div>
    <div class="stats" style="margin:12px 0"><div><b id="s-ok">0</b><span class="mute small">certos nesta sessão</span></div><div><b id="s-n">0</b><span class="mute small">feitos</span></div><div><b id="s-seq">0</b><span class="mute small">acertos seguidos</span></div><div><b id="s-best">${ses.best}</b><span class="mute small">recorde de sequência</span></div></div>
    <div id="dq"></div>`;
  $$('[data-k]', el).forEach(b => b.onclick = () => {
    const k = b.dataset.k; on = on.includes(k) ? on.filter(x => x !== k) : [...on, k]; if (!on.length) on = [k];
    TP.store.set('drillsOn', on); $$('[data-k]', el).forEach(x => x.setAttribute('aria-pressed', on.includes(x.dataset.k)));
  });
  let cnt = 0;
  const next = () => {
    const k = TP.pick(on), g = TP.drills[k].gen();
    const q = { ...g, id: 'drill-' + (cnt++), s: '' };
    const box = $('#dq', el); box.innerHTML = '';
    const qe = TP.question(q, { label: TP.drills[k].name, onAnswer: ok => {
      delete TP.prog.qa[q.id]; // treino não entra no histórico das questões fixas
      ses.n++; TP.prog.drills++;
      if (ok) { ses.ok++; ses.seq++; TP.prog.drillsOk++; TP.addXP(3); TP.bump('calc'); } else ses.seq = 0;
      if (ses.seq > ses.best) { ses.best = ses.seq; TP.store.set('drillBest', ses.best); }
      TP.save();
      $('#s-ok', el).textContent = ses.ok; $('#s-n', el).textContent = ses.n; $('#s-seq', el).textContent = ses.seq; $('#s-best', el).textContent = ses.best;
      const nb = document.createElement('button'); nb.className = 'btn acc'; nb.style.marginTop = '12px'; nb.textContent = 'Próximo exercício'; nb.onclick = next;
      qe.appendChild(nb); setTimeout(() => nb.focus({ preventScroll: true }), 50);
    } });
    box.appendChild(qe);
    const inp = $('input', qe); if (inp) inp.focus({ preventScroll: true });
  };
  next();
} };

// ---------------- FLASHCARDS (caixas de Leitner) ----------------
const FORM = [
  ['Expectativa (em R)', 'E = WR × ganho médio − (1 − WR) × perda média. Ex.: 45% × 2R − 55% × 1R = +0,35R por trade.'],
  ['Acerto de equilíbrio', 'WR mínima = 1 ÷ (1 + payoff). Payoff 2 → 33,3%; payoff 1 → 50%.'],
  ['Profit factor', 'PF = soma dos ganhos ÷ soma das perdas. Acima de 1 = lucrativo; 1,3 a 2 é saudável.'],
  ['Vidas', 'Vidas = drawdown ÷ risco por trade. Abaixo de 8 vidas, você está apostando.'],
  ['Trades até a meta', 'Trades (média) = meta ÷ (expectativa em R × risco por trade). Ex.: 3.000 ÷ (0,3 × 250) = 40.'],
  ['Aprovação sem vantagem', 'P(aprovar) ≈ drawdown ÷ (drawdown + meta), com drawdown estático. Trailing e custos pioram.'],
  ['Tamanho da posição', 'Contratos = risco em dinheiro ÷ (stop em pontos × valor do ponto), sempre arredondando para baixo.'],
  ['Resultado em R', 'R = resultado em dinheiro ÷ risco inicial em dinheiro.'],
  ['Regra de consistência', 'Lucro total mínimo = maior dia ÷ X%. Ex.: 1.800 ÷ 40% = 4.500.'],
  ['Piso do trailing EOD', 'Piso = maior fechamento − drawdown, nunca acima do saldo inicial (quando trava). Só sobe no fechamento.'],
  ['Piso do trailing intradiário', 'Piso = maior saldo atingido (inclusive lucro aberto) − drawdown. Sobe em tempo real.'],
  ['Kelly', 'f* = WR − (1 − WR) ÷ payoff. Use de 1/4 a 1/8 dessa fração.'],
  ['VWAP', 'VWAP = Σ(preço típico × volume) ÷ Σ volume. Preço típico = (máx + mín + fech.) ÷ 3.'],
  ['True Range', 'TR = maior entre máx − mín, |máx − fech. anterior| e |mín − fech. anterior|. ATR = média dos TR.'],
  ['Sequência de perdas', 'Chance de as próximas k serem todas perdas = (1 − WR)^k. Em centenas de trades, ver uma sequência longa é quase certo.'],
  ['Fuso NY → Brasília', 'Horário de verão nos EUA (março a novembro): Brasília = ET + 1h. Fora dele: ET + 2h.'],
  ['Saque da conta financiada', 'Saque máximo = saldo − saldo mínimo exigido; você recebe o saque × a sua parte (ex.: 90%).'],
  ['Nota de processo', 'Rotina pré-mercado 2 + só setups do plano 3 + tamanho e stops 3 + limites e pausas 2 = 10.']
].map(([t, d]) => ({ t: 'Fórmula: ' + t, d, f: 1 }));

TP.views.flashcards = { title: 'Flashcards', render(el) {
  const boxes = TP.store.get('cards', {});
  let inv = TP.store.get('cardsInv', false), dk = TP.store.get('cardsDeck', 'g'), cur = null, flipped = false;
  const deck = () => dk === 'f' ? FORM : dk === 't' ? [...TP.glossary, ...FORM] : TP.glossary;
  const box = t => boxes[t] || 1;
  const pickCard = () => {
    const w = deck().map(c => ({ c, w: [0, 16, 8, 4, 2, 1][box(c.t)] }));
    let r = Math.random() * w.reduce((a, b) => a + b.w, 0);
    for (const x of w) { if ((r -= x.w) <= 0 && x.c !== cur) return x.c; }
    return TP.pick(deck());
  };
  const draw = () => {
    const counts = [1, 2, 3, 4, 5].map(b => deck().filter(c => box(c.t) === b).length);
    el.innerHTML = `<h1 style="margin-top:28px">Flashcards</h1>
      <p class="mute">Clique no cartão para virar. Cartões que você sabe sobem de caixa e aparecem menos; os que erra voltam para a caixa 1.</p>
      <div class="tabs">${[['g', 'Glossário (' + TP.glossary.length + ')'], ['f', 'Fórmulas (' + FORM.length + ')'], ['t', 'Tudo']].map(([k, l]) => `<button aria-pressed="${dk === k}" data-dk="${k}">${l}</button>`).join('')}</div>
      <div class="boxes" aria-label="Cartões por caixa">${counts.map((n, i) => `<div><b>${n}</b>caixa ${i + 1}</div>`).join('')}</div>
      <div class="row" style="margin:14px 0"><label style="display:flex;gap:8px;align-items:center;margin:0;color:var(--ink)"><input type="checkbox" id="inv" style="width:auto;min-height:0" ${inv ? 'checked' : ''}> Modo inverso: ver a definição e lembrar o termo</label></div>
      <button class="flash ${flipped ? 'back' : ''}" id="card" aria-live="polite">${flipped
        ? `<span class="term" style="font-size:28px;margin-bottom:12px">${esc(cur.t)}</span><span class="def">${TP.md(cur.d).replace(/^<p>|<\/p>$/g, '')}</span>`
        : inv ? `<span class="def" style="font-size:22px">${TP.md(cur.d).replace(/^<p>|<\/p>$/g, '')}</span><span class="small" style="margin-top:14px;font-weight:600">Qual é o termo?</span>`
              : `<span class="term">${esc(cur.t)}</span><span class="small" style="margin-top:14px;font-weight:600">${cur.f ? 'Qual é a fórmula?' : 'O que significa?'}</span>`}</button>
      <div class="big2" style="margin-top:12px"><button class="btn ghost" id="no" ${flipped ? '' : 'disabled'}>Não sabia</button><button class="btn" id="yes" ${flipped ? '' : 'disabled'}>Sabia</button></div>
      <p class="small mute">Caixa atual deste cartão: ${box(cur.t)} de 5.</p>`;
    $$('[data-dk]', el).forEach(b => b.onclick = () => { dk = b.dataset.dk; TP.store.set('cardsDeck', dk); cur = pickCard(); flipped = false; draw(); });
    $('#card', el).onclick = () => { flipped = !flipped; draw(); };
    $('#inv', el).onchange = e => { inv = e.target.checked; TP.store.set('cardsInv', inv); flipped = false; draw(); };
    const ans = ok => { boxes[cur.t] = ok ? Math.min(5, box(cur.t) + 1) : 1; TP.store.set('cards', boxes); if (ok) TP.addXP(2); TP.bump('cards'); cur = pickCard(); flipped = false; draw(); };
    $('#no', el).onclick = () => ans(false); $('#yes', el).onclick = () => ans(true);
  };
  if (!TP.glossary.length) { el.innerHTML = '<p>Glossário não encontrado.</p>'; return; }
  cur = pickCard(); draw();
} };

// ---------------- PROVA FINAL ----------------
TP.views.prova = { title: 'Prova final', render(el) {
  const ex = TP.prog.exam || { best: 0, hist: [] };
  let timer = null;
  const start = () => {
    const qs = TP.Q.prova, ends = Date.now() + 90 * 60000;
    el.innerHTML = `<div class="row" style="justify-content:space-between;margin-top:24px;position:sticky;top:61px;background:var(--bg);z-index:5;padding:8px 0;border-bottom:1px solid var(--line)">
      <h2 style="margin:0">Prova final</h2><span class="timer" id="tm">90:00</span></div>
      <p class="mute">Sem consulta. Você só vê a correção ao entregar.</p>
      <form id="pf">${qs.map((q, i) => `<div class="q"><div class="qh"><span>Questão ${i + 1} de ${qs.length}</span></div><p class="qt">${esc(q.q)}</p>
        ${q.o ? TP.shuffle(q.o.map((_, j) => j)).map(j => `<label class="opt" style="display:flex;gap:10px;align-items:center;font-weight:400;color:var(--ink);margin:7px 0"><input type="radio" name="p${i}" value="${j}" style="width:auto;min-height:0;accent-color:var(--acc)"> ${esc(q.o[j])}</label>`).join('')
              : `<input id="pfn${i}" name="p${i}" inputmode="decimal" autocomplete="off" placeholder="Resposta${q.u ? ' (' + esc(q.u) + ')' : ''}" aria-label="Resposta da questão ${i + 1}">`}</div>`).join('')}
        <button class="btn acc" type="submit" style="width:100%;min-height:54px;font-size:18px">Entregar prova</button></form>`;
    const tm = $('#tm', el);
    timer = setInterval(() => {
      const s = Math.max(0, Math.round((ends - Date.now()) / 1000));
      if (!document.body.contains(tm)) { clearInterval(timer); return; }
      tm.textContent = String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
      if (!s) { clearInterval(timer); grade(); }
    }, 1000);
    const grade = () => {
      clearInterval(timer);
      const f = $('#pf', el), res = qs.map((q, i) => {
        if (q.o) { const c = f.querySelector(`input[name=p${i}]:checked`); return { q, ok: !!c && +c.value === q.a, given: c ? q.o[+c.value] : '(em branco)' }; }
        const v = TP.parseNum(f.elements['p' + i].value); return { q, ok: !isNaN(v) && TP.checkNum(q, v), given: f.elements['p' + i].value || '(em branco)' };
      });
      const ok = res.filter(r => r.ok).length, pct = Math.round(ok / qs.length * 100);
      ex.best = Math.max(ex.best || 0, pct); ex.hist = [...(ex.hist || []), { d: TP.today(), pct }].slice(-20);
      TP.prog.exam = ex; TP.addXP(ok * 8);
      el.innerHTML = `<h1 style="margin-top:28px">Resultado</h1>
        <div class="score" style="color:${pct >= 80 ? 'var(--ok)' : 'var(--bad)'}">${pct}%</div>
        <p style="font-size:18px">${ok} de ${qs.length} questões. ${pct >= 80 ? 'Aprovado. Agora o próximo passo é provar isso no simulador: duas avaliações simuladas seguidas sem violar regras.' : 'Ainda não. Revise as questões erradas abaixo, volte às aulas e tente de novo.'}</p>
        <div class="row"><button class="btn acc" id="again">Fazer de novo</button><a class="btn ghost" href="#aulas">Voltar às aulas</a></div>
        ${res.map((r, i) => `<div class="q"><div class="qh"><span>Questão ${i + 1}</span><span>${r.ok ? 'Certa' : 'Errada'}</span></div><p class="qt">${esc(r.q.q)}</p>
          <div class="fb ${r.ok ? 'ok' : 'no'}">Sua resposta: ${esc(r.given)}${r.ok ? '' : '\nCorreta: ' + esc(r.q.o ? r.q.o[r.q.a] : TP.fmtAns(r.q))}${r.q.e ? '\n' + esc(r.q.e) : ''}</div></div>`).join('')}`;
      $('#again', el).onclick = start; scrollTo(0, 0);
    };
    $('#pf', el).onsubmit = e => { e.preventDefault(); grade(); };
  };
  el.innerHTML = `<h1 style="margin-top:28px">Prova final</h1>
    <p style="font-size:18px;max-width:40em">25 questões sobre os três níveis. 90 minutos. Sem consulta. Nota mínima: <strong>80%</strong>. Só compre uma avaliação real depois de passar aqui e no simulador.</p>
    <div class="stats"><div><b>${ex.best ? ex.best + '%' : '—'}</b><span class="mute small">melhor nota</span></div><div><b>${(ex.hist || []).length}</b><span class="mute small">tentativas</span></div></div>
    ${(ex.hist || []).length ? `<div class="bars">${ex.hist.slice(-8).map(h => `<div class="r"><span>${esc(h.d.split('-').reverse().join('/'))}</span><div class="t"><span class="${h.pct >= 80 ? '' : 'a'}" style="width:${h.pct}%"></span></div><span>${h.pct}%</span></div>`).join('')}</div>` : ''}
    <p><button class="btn acc" id="go">Começar a prova</button></p>`;
  $('#go', el).onclick = start;
} };
})();
