(() => {
const BASE = '/Low-Island/';
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, cls, html = '') => Object.assign(document.createElement(tag), { className: cls, innerHTML: html });
const get = (s, k) => { try { return s.getItem(k); } catch { return null; } };
const set = (s, k, v) => { try { s.setItem(k, v); } catch {} };

const keep = (node, active = () => true) => new MutationObserver(() => {
  if (active() && !node.isConnected) document.body.append(node);
}).observe(document.documentElement, { childList: true, subtree: true });

/* neve em 3 profundidades; o ponteiro muda o vento */
let wind = 0.3, gust = 0;
function snow(canvas, count) {
  if (calm) return;
  const c = canvas.getContext('2d');
  const size = () => { canvas.width = innerWidth; canvas.height = innerHeight; };
  size(); addEventListener('resize', size);
  const flakes = Array.from({ length: count }, () => ({ x: Math.random() * innerWidth, y: Math.random() * innerHeight, z: Math.random() }));
  let last = 0;
  (function frame(t) {
    if (!canvas.isConnected) return;
    const d = Math.min((t - last) / 16.7 || 1, 3); last = t;
    c.clearRect(0, 0, canvas.width, canvas.height);
    c.fillStyle = c.strokeStyle = '#e4f4f6';
    gust *= 0.97;
    for (const f of flakes) {
      const vx = (wind + gust + Math.sin(t / 900 + f.z * 20) * 0.3) * (0.4 + f.z * 2);
      f.x = (f.x + vx * d + canvas.width) % canvas.width;
      f.y = (f.y + (0.3 + f.z * 1.3) * d) % canvas.height;
      c.globalAlpha = 0.25 + f.z * 0.6;
      c.lineWidth = 0.5 + f.z * 2;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x - vx * 2, f.y - 1); c.stroke();
    }
    requestAnimationFrame(frame);
  })(0);
}

/* intercepta o clique ANTES da troca, para linha e tela andarem juntas */
let replay = false, busy = false;
addEventListener('click', e => {
  const a = e.target.closest?.('a[href^="' + BASE + '"]');
  if (!a || replay || calm || !document.startViewTransition || e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
  const target = a.getAttribute('href').replace(BASE, '').replace(/\/$/, '');
  const now = location.pathname.replace(BASE, '').replace(/\/$/, '');
  if (target === (now === 'inicio' ? '' : now)) return;
  e.preventDefault(); e.stopPropagation();
  if (busy) return;
  busy = true;
  const root = document.documentElement, area = document.querySelector('.workspace');
  scrollTo(0, 0);
  const r = area.getBoundingClientRect();
  root.style.setProperty('--from', r.left + 'px');
  root.style.setProperty('--to', r.right + 'px');
  root.classList.add('m-moving');
  const line = el('div', 'm-line');
  const t = document.startViewTransition(() => new Promise(done => {
    let timer;
    const end = () => { watch.disconnect(); clearTimeout(timer); clearTimeout(limit); done(); };
    const watch = new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(end, 80); });
    watch.observe(area, { childList: true, subtree: true, attributes: true });
    const limit = setTimeout(end, 900);
    root.classList.add('m-arrived');
    document.body.append(line);
    replay = true; a.click(); replay = false;
  }));
  t.finished.finally(() => { line.remove(); root.classList.remove('m-moving'); busy = false; });
}, true);

addEventListener('load', () => setTimeout(() => {
  const canvas = el('canvas', 'm-snow');
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  snow(canvas, innerWidth < 700 ? 45 : 110);
  keep(canvas);
  let path;
  const sync = () => {
    document.querySelectorAll('.quick-card:not([data-tilt])').forEach(n => n.dataset.tilt = '');
    if (path === location.pathname) return;
    path = location.pathname;
  };
  sync();
  new MutationObserver(sync).observe(document.body, { childList: true, subtree: true });
  addEventListener('popstate', () => setTimeout(sync, 50));
  if (calm) return;
  addEventListener('pointermove', e => {
    wind = (e.clientX / innerWidth - 0.5) * 1.6;
    const t = e.target.closest?.('[data-tilt], .expedition-banner');
    if (!t) return;
    const r = t.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    t.style.setProperty('--x', x * 100 + '%'); t.style.setProperty('--y', y * 100 + '%');
    if (t.hasAttribute('data-tilt')) {
      t.style.setProperty('--rx', (0.5 - y) * 8 + 'deg'); t.style.setProperty('--ry', (x - 0.5) * 8 + 'deg');
    } else {
      t.style.setProperty('--px', (0.5 - x) * 18 + 'px'); t.style.setProperty('--py', (0.5 - y) * 12 + 'px');
    }
  }, { passive: true });
  document.addEventListener('pointerout', e => {
    const t = e.target.closest?.('[data-tilt]');
    if (t && !t.contains(e.relatedTarget)) { t.style.setProperty('--rx', '0deg'); t.style.setProperty('--ry', '0deg'); }
  });
}, 200));
})();
(() => {
const KEY='li_dados'; let log=[];
try{log=JSON.parse(localStorage.getItem(KEY))||[]}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(log))}catch{}};
const die=n=>{const a=new Uint32Array(1),lim=4294967296-(4294967296%n);do crypto.getRandomValues(a);while(a[0]>=lim);return a[0]%n+1};
const sg=n=>n<0?'− '+-n:'+ '+n;
const node=(tag,cls,text='')=>Object.assign(document.createElement(tag),{className:cls,textContent:text});
const box=node('section','tray');box.setAttribute('aria-label','Rolagem de dados');
box.innerHTML='<div class="tray-last" aria-live="polite"></div><ol aria-label="Giros anteriores"></ol><details><summary>Rolagem livre</summary><div class="tray-free"><label>Bônus <input type="number" value="0"></label>'+[4,6,8,10,12,20,100].map(n=>`<button type="button" data-d="${n}">d${n}</button>`).join('')+'<button type="button" data-d="2">2d6</button><button type="button" data-x>Limpar histórico</button></div></details>';
const last=box.querySelector('.tray-last'),list=box.querySelector('ol');
const text=r=>`${r.name}: [${r.dice.join(', ')}] ${sg(r.mod)}`;
function draw(){const [r,...old]=log;
last.replaceChildren(...(r?[...r.dice.map(v=>node('span','tray-die',v)),node('span','',`${r.name} (${r.dice.length}d${r.faces} ${sg(r.mod)})`),node('strong','',r.total)]:[node('span','','Toque em Rolar numa perícia para girar os dados.')]));
list.replaceChildren(...old.map(o=>{const li=node('li','',text(o)+' = ');li.append(node('b','',o.total));return li}))}
function rolar(name,qty,faces,mod){const dice=Array.from({length:qty},()=>die(faces));log.unshift({name,dice,faces,mod,total:dice.reduce((a,b)=>a+b,mod)});log=log.slice(0,9);save();draw()}
list.addEventListener('wheel',e=>{const x=list.scrollLeft;list.scrollLeft+=e.deltaY;if(list.scrollLeft!==x)e.preventDefault()},{passive:false});
box.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(!b.dataset.d){log=[];save();draw();return}const n=+b.dataset.d,m=Math.trunc(+box.querySelector('input').value)||0;rolar('Rolagem livre',n===2?2:1,n===2?6:n,m)};
function decorate(){const sheet=document.querySelector('[data-character-sheet]');if(!sheet)return;
if(!sheet.contains(box)){draw();sheet.firstElementChild?sheet.firstElementChild.after(box):sheet.append(box)}
sheet.querySelectorAll('p > small').forEach(s=>{const p=s.parentElement;if(p.querySelector('.roll')||!/2d6\s*[+-]?\d+/.test(s.textContent))return;
const b=node('button','roll','Rolar');b.type='button';
b.onclick=()=>{const m=s.textContent.match(/2d6\s*([+-]?\d+)/);if(!m)return;const i=p.querySelector('input:not([type=number])');rolar((i?i.value:p.textContent.split(':')[0]).trim(),2,6,+m[1])};s.after(b)})}
setTimeout(()=>{decorate();new MutationObserver(decorate).observe(document.body,{childList:true,subtree:true})},600);
})();

/* ao abrir a raiz do site, entra de fato na aba do mapa (marca o menu e carrega o mapa) */
addEventListener('load', function openMap(tries = 20) {
  if (location.pathname !== '/Low-Island/') return;
  const link = document.querySelector('.sidebar a[href="/Low-Island/mapa"]');
  // espera o React assumir o link; clicar antes disso recarregaria a página
  if (link && Object.keys(link).some(k => k.startsWith('__react'))) return link.click();
  const left = typeof tries === 'number' ? tries : 20;
  if (left) setTimeout(() => openMap(left - 1), 100);
});
