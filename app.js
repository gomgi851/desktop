import { PROJECTS } from './projects.js';
import { flute, lens } from './glass.js';

const $ = id => document.getElementById(id);
const canvases = [...document.querySelectorAll('canvas')], rail = $('rail'), drop = $('drop');
let current = -1, front = 0, shown;

rail.innerHTML = PROJECTS.map(p =>
  `<li><a href="${p.url}" target="_blank" rel="noopener" aria-label="${p.name}, ${p.local ? '내 PC에서 열기' : '웹에서 열기'}"><img src="icons/${p.id}.svg" alt=""></a></li>`).join('');
const links = [...rail.querySelectorAll('a')];

const load = src => { const i = new Image(); i.src = src; return i; };
const shots = PROJECTS.map(p => load(`img/${p.id}.jpg`));
// 배경은 미리 풀어 두고 평균색도 한 번만 구해, 커서를 옮길 때는 그리기만 한다
const scenes = PROJECTS.map(async p => {
  const img = load(p.bg);
  await img.decode();
  const c = new OffscreenCanvas(1, 1).getContext('2d', { willReadFrequently: true });
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, 0, 0, 1, 1);
  return { bitmap: await createImageBitmap(img), tint: `rgb(${c.getImageData(0, 0, 1, 1).data.slice(0, 3).join(' ')})` };
});
scenes.forEach(s => s.catch(() => {}));

function placeDrop() {
  const a = links[current], size = a.offsetWidth + 22, li = a.parentElement;
  drop.style.width = drop.style.height = `${size}px`;
  drop.style.translate = `${li.offsetLeft - rail.scrollLeft - 11}px -50%`;
}

function paint() {
  front ^= 1;
  flute(canvases[front], shown.bitmap);
  canvases[front].classList.add('on');
  canvases[front ^ 1].classList.remove('on');
  document.body.style.setProperty('--tint', shown.tint);
}

async function select(i) {
  if (i === current) return;
  current = i;
  const p = PROJECTS[i];
  $('name').textContent = p.name;
  $('desc').textContent = p.desc;
  $('go').textContent = p.local ? '내 PC에서 열기' : '웹에서 열기';
  $('go').href = $('pane').href = p.url;
  links.forEach((a, j) => j === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const li = links[i].parentElement;
  if (li.offsetLeft < rail.scrollLeft + 20 || li.offsetLeft + li.offsetWidth > rail.scrollLeft + rail.clientWidth - 20)
    rail.scrollLeft = li.offsetLeft - (rail.clientWidth - li.offsetWidth) / 2;
  placeDrop();
  $('shot').src = shots[i].src;
  const scene = await scenes[i].catch(() => {});
  if (current !== i || !scene) return;
  shown = scene;
  paint();
}

let hover; // 빠르게 스쳐 지나갈 때 번쩍이지 않게 잠깐 기다린다
rail.addEventListener('pointerleave', () => clearTimeout(hover));
links.forEach((a, i) => { a.addEventListener('pointerenter', () => { clearTimeout(hover); hover = setTimeout(select, 70, i); }); a.addEventListener('focus', () => { clearTimeout(hover); select(i); }); });
addEventListener('keydown', e => {
  const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
  if (!step || e.altKey || e.ctrlKey || e.metaKey) return;
  e.preventDefault();
  links[(current + step + links.length) % links.length].focus();
});
rail.addEventListener('scroll', placeDrop);
addEventListener('resize', () => { placeDrop(); if (shown) paint(); });

const glasses = [...document.querySelectorAll('.glass')];
let light = 0;
addEventListener('pointermove', e => {
  cancelAnimationFrame(light);
  light = requestAnimationFrame(() => glasses.map(g => [g, g.getBoundingClientRect()]).forEach(([g, r]) => {
    g.style.setProperty('--x', `${e.clientX - r.left}px`);
    g.style.setProperty('--y', `${e.clientY - r.top}px`);
  }));
});

function tick() {
  const d = new Date();
  $('time').textContent = d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit', hour12: false });
  $('date').textContent = d.toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' });
}
tick();
setInterval(tick, 5000);

const fromHash = PROJECTS.findIndex(p => `#${p.id}` === location.hash);
select(fromHash < 0 ? 4 : fromHash);
lens($('pane'), { bezel: 30, power: 90, blur: 1 });
lens(document.querySelector('.slab'), { bezel: 36, power: 110, blur: 9 });
lens(document.querySelector('.tray'), { bezel: 30, power: 80, blur: 3 });
lens(drop, { bezel: 20, power: 34, blur: 0 });
