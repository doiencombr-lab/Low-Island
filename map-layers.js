/* Camadas do mapa: só mudam o que ESTE jogador vê (guardado no navegador dele). */
(() => {
const KEY = 'm-layers', root = document.documentElement;
const state = { towers: true, paths: true, bases: true, sirens: true, alerts: false };
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch {}
const box = (id, label) => `<label><input type="checkbox" data-k="${id}"> ${label}</label>`;
const panel = document.createElement('details');
panel.className = 'm-layers'; panel.open = innerWidth > 1000; panel.hidden = true;
panel.innerHTML = `<summary>Meu mapa</summary>
<fieldset><legend>Mostrar</legend>${box('towers', 'Torres')}${box('paths', 'Caminhos')}${box('bases', 'Bases')}${box('sirens', 'Esconder Sirenes')}</fieldset>
<fieldset><legend>Filtro</legend>${box('alerts', 'Mostrar apenas alertas')}<p role="status"></p></fieldset>
<fieldset><legend>Ir até</legend><div class="m-places"></div><button type="button" data-home>Ver a ilha inteira</button></fieldset>`;
document.body.append(panel);
const places = panel.querySelector('.m-places'), status = panel.querySelector('p');
let view = [0, 0, 800, 700], frame, drawn = false, names = '', picked = null, timer;

function apply() {
  for (const k in state) {
    /* sirenes: a caixa significa "esconder" e só vale para comandante e desenvolvedor */
    const hide = k === 'sirens' && !state[k] && !!window.podeVerSirenes?.();
    root.toggleAttribute('data-map-' + k, k === 'alerts' ? state[k] : k === 'sirens' ? hide : !state[k]);
    panel.querySelector(`[data-k="${k}"]`).checked = k === 'sirens' ? !state[k] : state[k];
  }
}
panel.onchange = e => {
  const k = e.target.dataset.k;
  state[k] = k === 'sirens' ? !e.target.checked : e.target.checked;
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
  apply();
};
function fly(to) {
  const svg = document.getElementById('map'), from = [...view], start = performance.now();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  cancelAnimationFrame(frame);
  (function step(t) {
    const k = calm ? 1 : Math.min(1, Math.max(0, (t - start) / 800)), e = 1 - (1 - k) ** 3;
    view = from.map((v, i) => v + (to[i] - v) * e);
    svg?.setAttribute('viewBox', view.join(' '));
    if (k < 1) frame = requestAnimationFrame(step);
  })(start);
}
const baseAt = i => document.querySelectorAll('#map g[data-a="base"]')[i];
const card = document.createElement('div');
card.className = 'm-picked'; card.hidden = true; card.setAttribute('aria-live', 'polite');
panel.querySelector('summary').after(card);
function highlight() {
  document.querySelectorAll('#map .m-ping').forEach(n => n.remove());
  document.querySelectorAll('#map [data-sel]').forEach(n => n.removeAttribute('data-sel'));
  const g = picked === null ? null : baseAt(picked);
  if (!g) return;
  const c = g.querySelector('circle'), ping = c.cloneNode();
  ping.setAttribute('class', 'm-ping'); ping.removeAttribute('style');
  g.dataset.sel = ''; g.append(ping);
}
/* a espera deixa o "dois toques" do mapa funcionar antes de a visão se mover */
function select(i, wait = 0) {
  clearTimeout(timer);
  picked = i; highlight();
  const g = i === null ? null : baseAt(i);
  card.hidden = !g;
  if (g) card.innerHTML = `<b>${g.querySelector('text').textContent}</b><span>${g.dataset.alert === '1' ? 'Em alerta' : 'Sem alertas'}</span><small>Dois toques no mapa abrem a base.</small>`;
  timer = setTimeout(() => {
    if (!g) return fly([0, 0, 800, 700]);
    const now = baseAt(i);
    if (!now) return;
    const c = now.querySelector('circle'), m = now.parentNode.transform?.baseVal.consolidate()?.matrix;
    const x = +c.getAttribute('cx'), y = +c.getAttribute('cy');
    fly([(m ? m.a * x + m.e : x) - 250, (m ? m.d * y + m.f : y) - 218, 500, 437]);
  }, wait);
}
panel.querySelector('[data-home]').onclick = () => select(null);
addEventListener('click', e => {
  const map = e.target.closest?.('#map');
  if (!map) return;
  const g = e.target.closest('g[data-a="base"]');
  if (!g) { if (picked !== null) select(null); return; }
  const i = [...map.querySelectorAll('g[data-a="base"]')].indexOf(g);
  select(i === picked && e.detail < 2 ? null : i, 420);
}, true);

function tag() {
  if (!panel.isConnected) document.body.append(panel);
  apply();
  const svg = document.getElementById('map') || document.querySelector('#main svg [data-sirene]')?.ownerSVGElement;
  panel.hidden = !svg;
  root.classList.toggle('m-has-map', !!svg);
  if (!svg) { clearTimeout(timer); view = [0, 0, 800, 700]; drawn = false; picked = null; card.hidden = true; return; }
  const mark = (n, layer, alert) => { n.dataset.layer = layer; n.dataset.alert = alert ? '1' : '0'; };
  svg.querySelectorAll('line.trail').forEach(n => mark(n, 'paths'));
  svg.querySelectorAll('line[opacity=".6"]:not(.trail)').forEach(n => mark(n, 'towers'));
  svg.querySelectorAll('polygon + text[font-weight="bold"][font-size="14"]').forEach(t => {
    const p = t.previousElementSibling, alert = p.getAttribute('fill') !== 'var(--ink)';
    mark(p, 'towers', alert); mark(t, 'towers', alert);
  });
  const main = svg.querySelector('g[data-v="com"]');
  if (main) mark(main, 'towers', main.querySelector('polygon').getAttribute('fill') !== 'var(--ok)');
  const bases = [...svg.querySelectorAll('g[data-a="base"]')];
  bases.forEach(g => mark(g, 'bases', g.querySelector('circle').getAttribute('fill') !== 'var(--ok)'));
  /* mapa do comandante: bases são pontos soltos */
  svg.querySelectorAll('circle[r="6"] + text').forEach(t => { mark(t.previousElementSibling, 'bases'); mark(t, 'bases'); });
  let ringing = 0;
  svg.querySelectorAll('g').forEach(g => {
    const title = g.querySelector(':scope > title')?.textContent || '';
    if (title.startsWith('Sirene')) {
      mark(g, 'sirens', /tocando|quebrada/.test(title));
      if (title.includes('tocando')) ringing++;
    } else if (g.getAttribute('pointer-events') === 'none' && g.querySelector(':scope > circle[stroke="#e31b1b"]')) mark(g, 'sirens', true);
  });
  panel.querySelector('[data-k="sirens"]').parentElement.hidden = !window.podeVerSirenes?.();
  const count = svg.querySelectorAll('[data-alert="1"]:is(g, polygon):not([data-layer="sirens"])').length;
  status.textContent = [count && `${count} ponto(s) em alerta`, ringing && `${ringing} sirene(s) tocando`].filter(Boolean).join(', ') || 'Nenhum alerta no momento';
  places.parentElement.hidden = !bases.length;
  if (!bases.length) { clearTimeout(timer); picked = null; card.hidden = true; view = [0, 0, 800, 700]; }

  const list = bases.map(g => g.querySelector('text').textContent);
  if (list.join() !== names) {
    names = list.join();
    places.replaceChildren(...list.map((name, i) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = name;
      b.onclick = () => select(i);
      return b;
    }));
  }
  if (picked !== null && !svg.querySelector('.m-ping')) highlight();
  if (view[2] !== 800) svg.setAttribute('viewBox', view.join(' '));
  if (!drawn) { drawn = true; root.classList.add('m-draw'); setTimeout(() => root.classList.remove('m-draw'), 3000); }
}
apply();
const watch = new MutationObserver(() => { tag(); watch.takeRecords(); });
tag();
watch.observe(document.body, { childList: true, subtree: true });
})();
