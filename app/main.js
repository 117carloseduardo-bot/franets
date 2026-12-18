// Navegação por hash (#inicio, #aulas, #a-nome-da-aula, ...) e cabeçalho.
(() => {
const TP = window.TP, { esc, $ } = TP;
TP.parseCourse();
const NAV = [['inicio', 'Início'], ['aulas', 'Aulas'], ['exercicios', 'Exercícios'], ['treino', 'Treino'], ['pregao', 'Pregão simulado'], ['laboratorio', 'Laboratório'], ['flashcards', 'Flashcards'], ['diario', 'Diário'], ['plano', 'Meu plano'], ['prova', 'Prova final']];
const nav = $('#nav');
nav.innerHTML = NAV.map(([k, t]) => `<a href="#${k}" data-k="${k}">${t}</a>`).join('');
TP.renderXP = () => { const r = TP.rank(TP.prog.xp); $('#xp').innerHTML = `${TP.fmt0(TP.prog.xp)} XP <small>${esc(r.name)}</small>`; };
TP.go = () => {
  TP.cleanup?.(); TP.cleanup = null;
  const h = decodeURIComponent(location.hash.slice(1)) || 'inicio', view = $('#view');
  const key = h.startsWith('a-') ? 'aulas' : TP.views[h] ? h : 'inicio';
  [...nav.children].forEach(a => a.dataset.k === key ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  const cur = nav.querySelector('[aria-current]'); cur?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  try {
    if (h.startsWith('a-')) TP.lessonView(view, h); else TP.views[key].render(view);
  } catch (err) { view.innerHTML = `<p class="card">Algo deu errado ao abrir esta tela: ${esc(err.message)}</p>`; console.error(err); }
  scrollTo(0, 0);
};
addEventListener('hashchange', TP.go);
TP.renderXP(); TP.go();
})();
