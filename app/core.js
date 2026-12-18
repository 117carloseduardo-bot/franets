// Núcleo: armazenamento, utilidades, renderizador de Markdown, leitura do curso, progresso e componente de questões.
(() => {
const TP = window.TP = { views: {}, nav: [] };

// ---------- armazenamento local (só neste navegador) ----------
const PFX = 'mesaescola:';
TP.store = {
  get(k, d) { try { const v = localStorage.getItem(PFX + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(PFX + k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(PFX + k); } catch {} }
};

// ---------- utilidades ----------
TP.$ = (s, r = document) => r.querySelector(s);
TP.$$ = (s, r = document) => [...r.querySelectorAll(s)];
TP.esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
TP.slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
TP.fmt = (n, d = 2) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
TP.fmt0 = n => Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 });
TP.money = (n, cur = 'US$') => (n < 0 ? '−' : '') + cur + ' ' + TP.fmt(Math.abs(n));
TP.pct = (n, d = 1) => TP.fmt(n * 100, d) + '%';
TP.rnd = (a, b) => a + Math.random() * (b - a);
TP.ri = (a, b) => Math.floor(TP.rnd(a, b + 1));
TP.pick = a => a[Math.floor(Math.random() * a.length)];
TP.shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
TP.today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };

// Lê números escritos no padrão brasileiro ou americano: "5.000,50", "5000.5", "−275", "US$ 65", "40%".
TP.parseNum = s => {
  if (s == null) return NaN;
  let t = String(s).trim().replace(/[−–]/g, '-').replace(/[^\d.,\-]/g, '');
  if (!t || t === '-') return NaN;
  if (t.includes(',')) t = t.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return parseFloat(t);
};

TP.toast = (msg, ms = 2600) => {
  const el = document.createElement('div');
  el.className = 'toast'; el.textContent = msg; el.setAttribute('role', 'status');
  document.body.appendChild(el); setTimeout(() => el.remove(), ms);
};

// ---------- XP e progresso ----------
TP.prog = TP.store.get('prog', { xp: 0, read: {}, qa: {}, drills: 0, drillsOk: 0, streak: { last: '', n: 0 }, exam: null });
TP.save = () => { TP.store.set('prog', TP.prog); TP.renderXP?.(); };
TP.addXP = n => {
  const p = TP.prog; p.xp += n;
  const t = TP.today();
  if (p.streak.last !== t) {
    const y = new Date(); y.setDate(y.getDate() - 1);
    const ys = y.getFullYear() + '-' + String(y.getMonth() + 1).padStart(2, '0') + '-' + String(y.getDate()).padStart(2, '0');
    p.streak.n = p.streak.last === ys ? p.streak.n + 1 : 1; p.streak.last = t;
  }
  TP.save();
};
// Contadores do dia para as missões diárias.
TP.bump = k => { const t = TP.today(), d = TP.prog.day && TP.prog.day.d === t ? TP.prog.day : (TP.prog.day = { d: t }); d[k] = (d[k] || 0) + 1; TP.save(); };
TP.rank = xp => {
  const r = [[0, 'Aprendiz'], [300, 'Estagiário de mesa'], [900, 'Trader de simulador'], [2000, 'Candidato à avaliação'], [3800, 'Trader aprovado'], [6500, 'Trader financiado'], [10000, 'Gestor de risco']];
  let cur = r[0], next = null;
  for (let i = 0; i < r.length; i++) if (xp >= r[i][0]) { cur = r[i]; next = r[i + 1] || null; }
  return { name: cur[1], next };
};

// ---------- renderizador de Markdown (subconjunto usado pelo curso) ----------
const inline = s => {
  s = TP.esc(s);
  const codes = [];
  s = s.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return '\u0000' + (codes.length - 1) + '\u0000'; });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
       .replace(/(^|[\s(])\*([^*\s][^*]*?)\*(?=[\s).,;:!?]|$)/g, '$1<em>$2</em>')
       .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, t, h) => h.startsWith('#') ? '<span>' + t + '</span>' : '<a href="' + h + '" target="_blank" rel="noopener">' + t + '</a>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => '<code>' + codes[i] + '</code>');
};
TP.md = src => {
  const L = src.replace(/\r/g, '').split('\n'); let i = 0, out = '';
  const isTable = k => /^\s*\|/.test(L[k] || '') && /^\s*\|[\s:|-]+\|\s*$/.test(L[k + 1] || '');
  const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  while (i < L.length) {
    const l = L[i];
    if (/^```/.test(l)) { let b = []; i++; while (i < L.length && !/^```/.test(L[i])) b.push(L[i++]); i++; out += '<pre><code>' + TP.esc(b.join('\n')) + '</code></pre>'; continue; }
    if (/^\s*$/.test(l)) { i++; continue; }
    let m;
    if ((m = l.match(/^(#{1,4})\s+(.*)$/))) { const n = m[1].length; out += `<h${n}>${inline(m[2])}</h${n}>`; i++; continue; }
    if (/^---+\s*$/.test(l)) { out += '<hr>'; i++; continue; }
    if (isTable(i)) {
      const h = cells(L[i]); i += 2; let rows = [];
      while (i < L.length && /^\s*\|/.test(L[i])) rows.push(cells(L[i++]));
      const cls = h.length > 4 ? '' : ' class="stack"';
      out += `<div class="tbl"><table${cls}><thead><tr>${h.map(c => '<th>' + inline(c) + '</th>').join('')}</tr></thead><tbody>` +
        rows.map(r => '<tr>' + r.map(c => '<td>' + inline(c) + '</td>').join('') + '</tr>').join('') + '</tbody></table></div>';
      continue;
    }
    if (/^>\s?/.test(l)) { let b = []; while (i < L.length && /^>/.test(L[i])) b.push(L[i++].replace(/^>\s?/, '')); out += '<blockquote>' + TP.md(b.join('\n')) + '</blockquote>'; continue; }
    if (/^\s*([-*]|\d+\.)\s+/.test(l)) {
      const ord = /^\s*\d+\./.test(l); let items = [];
      while (i < L.length && /^\s*([-*]|\d+\.)\s+/.test(L[i])) {
        let t = L[i++].replace(/^\s*([-*]|\d+\.)\s+/, '');
        while (i < L.length && /^\s{2,}\S/.test(L[i]) && !/^\s*([-*]|\d+\.)\s+/.test(L[i])) t += ' ' + L[i++].trim();
        items.push(t);
      }
      const task = items.every(t => /^\[[ x]\]/.test(t));
      if (task) out += '<ul class="task">' + items.map(t => `<li><label style="display:inline;color:inherit;font-weight:400"><input type="checkbox"${t[1] === 'x' ? ' checked' : ''}>${inline(t.slice(3).trim())}</label></li>`).join('') + '</ul>';
      else out += (ord ? '<ol>' : '<ul>') + items.map(t => '<li>' + inline(t) + '</li>').join('') + (ord ? '</ol>' : '</ul>');
      continue;
    }
    let p = [];
    while (i < L.length && L[i].trim() && !/^(#{1,4}\s|```|>|---+\s*$|\s*([-*]|\d+\.)\s+)/.test(L[i]) && !isTable(i)) p.push(L[i++]);
    if (!p.length) { out += '<p>' + inline(L[i++]) + '</p>'; continue; }
    out += '<p>' + p.map(inline).join('<br>') + '</p>';
  }
  return out;
};

// ---------- leitura do curso em aulas ----------
TP.parseCourse = () => {
  const src = window.CURSO_MD || '';
  const lines = src.split('\n');
  const parts = [{ id: 0, name: 'Introdução', intro: '', lessons: [] }];
  let part = parts[0], cur = null;
  const flush = () => { if (cur) { cur.body = cur.lines.join('\n').replace(/\n---\s*$/, '').trim(); delete cur.lines; } };
  for (const l of lines) {
    let m;
    if ((m = l.match(/^# (?!#)(.*)$/))) {
      flush(); cur = null;
      if (/NÍVEL 1/.test(m[1])) part = { id: 1, name: 'Nível 1 · Fundamentos', intro: '', lessons: [] };
      else if (/NÍVEL 2/.test(m[1])) part = { id: 2, name: 'Nível 2 · Intermediário', intro: '', lessons: [] };
      else if (/NÍVEL 3/.test(m[1])) part = { id: 3, name: 'Nível 3 · Avançado', intro: '', lessons: [] };
      else if (/APÊNDICES/.test(m[1])) part = { id: 4, name: 'Apêndices', intro: '', lessons: [] };
      else continue;
      parts.push(part); continue;
    }
    if ((m = l.match(/^## (?!#)(.*)$/))) {
      flush();
      const title = m[1].trim();
      if (/^Sumário/.test(title)) { cur = { skip: true, lines: [] }; continue; }
      const sec = (title.match(/^(\d\.\d+)/) || [])[1] || '';
      const kind = /^Exercícios/.test(title) ? 'ex' : /^Gabarito/.test(title) ? 'gab' : /Prova final/.test(title) ? 'exam' : 'lesson';
      cur = { title, sec, kind, part: part.id, id: 'a-' + TP.slug(title), lines: [] };
      part.lessons.push(cur); continue;
    }
    if (cur) cur.lines.push(l);
    else if (part.id && !/^---\s*$/.test(l)) part.intro += l + '\n';
  }
  flush();
  parts.forEach(p => p.lessons = p.lessons.filter(x => !x.skip));
  TP.parts = parts;
  TP.lessons = parts.flatMap(p => p.lessons);
  // Glossário vira baralho de flashcards
  const g = TP.lessons.find(x => /Glossário/.test(x.title));
  TP.glossary = [];
  if (g) for (const l of g.body.split('\n')) {
    const m = l.match(/^\|\s*\*\*(.+?)\*\*\s*\|\s*(.+?)\s*\|\s*$/);
    if (m) TP.glossary.push({ t: m[1], d: m[2] });
  }
};

// ---------- componente de questão ----------
// q: {id, s, q, o:[...], a:indice} (múltipla escolha) ou {id, s, q, n:numero, t:tolerancia, u:'unidade'} (numérica)
TP.checkNum = (q, v) => Math.abs(v - q.n) <= (q.t ?? Math.max(0.005, Math.abs(q.n) * 0.002));
TP.question = (q, opts = {}) => {
  const el = document.createElement('div');
  el.className = 'q';
  const prev = TP.prog.qa[q.id];
  el.innerHTML = `<div class="qh"><span>${TP.esc(opts.label || (q.s ? 'Seção ' + q.s : ''))}</span><span>${prev === 1 ? 'Já acertou' : prev === 0 ? 'Errou antes' : ''}</span></div>
    <p class="qt">${TP.esc(q.q)}</p><div class="ans"></div><div class="fbw"></div>`;
  const ans = el.querySelector('.ans'), fbw = el.querySelector('.fbw');
  let done = false;
  const finish = (ok, extra = '') => {
    if (done) return; done = true;
    const first = TP.prog.qa[q.id] == null;
    TP.prog.qa[q.id] = ok ? 1 : 0;
    if (ok) { TP.addXP(first ? 10 : 2); if (!String(q.id).startsWith('drill-')) TP.bump('quest'); } else TP.save();
    fbw.innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><strong>${ok ? 'Correto.' : 'Não foi dessa vez.'}</strong> ${extra}${q.e ? '\n' + TP.esc(q.e) : ''}</div>`;
    opts.onAnswer?.(ok, q);
  };
  if (q.o) {
    const order = opts.noShuffle ? q.o.map((_, i) => i) : TP.shuffle(q.o.map((_, i) => i));
    ans.innerHTML = order.map(i => `<button class="opt" data-i="${i}">${TP.esc(q.o[i])}</button>`).join('');
    ans.addEventListener('click', e => {
      const b = e.target.closest('.opt'); if (!b || done) return;
      const i = +b.dataset.i, ok = i === q.a;
      TP.$$('.opt', ans).forEach(x => { x.disabled = true; if (+x.dataset.i === q.a) x.classList.add('right'); });
      if (!ok) b.classList.add('wrong');
      finish(ok);
    });
  } else {
    const id = 'n-' + q.id;
    ans.innerHTML = `<div class="numrow"><input id="${id}" inputmode="decimal" autocomplete="off" placeholder="Sua resposta${q.u ? ' (' + TP.esc(q.u) + ')' : ''}" aria-label="Resposta"><button class="btn">Conferir</button></div>`;
    const inp = ans.querySelector('input');
    const go = () => {
      const v = TP.parseNum(inp.value);
      if (isNaN(v)) { TP.toast('Digite um número. Ex.: 65 ou 1.300,50'); return; }
      inp.disabled = true; ans.querySelector('button').disabled = true;
      const ok = TP.checkNum(q, v);
      finish(ok, ok ? '' : 'Resposta: ' + TP.fmtAns(q) + '.');
    };
    ans.querySelector('button').onclick = go;
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  }
  return el;
};
TP.fmtAns = q => {
  const d = Number.isInteger(q.n) ? 0 : (String(q.n).split('.')[1] || '').length;
  const v = TP.fmt(q.n, Math.min(d, 4));
  if (!q.u) return v;
  if (/^(US\$|R\$)$/.test(q.u)) return q.u + ' ' + v;
  return v + ' ' + q.u;
};
})();
