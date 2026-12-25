// 유리 두 가지: flute()는 배경의 세로 홈 유리, lens()는 가장자리에서 뒤가 휘어 보이는 볼록 유리.
const NS = 'http://www.w3.org/2000/svg';

export function flute(canvas, img) {
  const W = canvas.width = innerWidth, H = canvas.height = innerHeight, k = Math.max(W / img.width, H / img.height);
  const pad = 40, soft = new OffscreenCanvas(W + pad * 2, H + pad * 2), s = soft.getContext('2d');
  s.filter = 'blur(5px) saturate(1.25)';
  s.drawImage(img, (W - img.width * k) / 2 + pad - 30, (H - img.height * k) / 2 + pad - 30, img.width * k + 60, img.height * k + 60);
  // 홈 하나가 뒤 그림을 2.2배 넓게 모아 보여 주되, 형태는 알아볼 수 있을 만큼만 휜다
  const x = canvas.getContext('2d'), n = Math.max(8, Math.round(W / 40)), w = W / n, wide = w * 2.2;
  for (let i = 0; i < n; i++) {
    x.drawImage(soft, pad + (i + .5) * w - wide / 2, pad, wide, H, i * w, 0, w + 1, H);
    const g = x.createLinearGradient(i * w, 0, (i + 1) * w, 0);
    g.addColorStop(0, '#ffffff80'); g.addColorStop(.06, '#ffffff24'); g.addColorStop(.4, '#ffffff00');
    g.addColorStop(.75, '#0000000a'); g.addColorStop(1, '#0000003d');
    x.fillStyle = g; x.fillRect(i * w, 0, w + 1, H);
  }
}

// backdrop-filter에 SVG 굴절을 쓸 수 있는 건 Chromium뿐이라 나머지는 CSS의 흐림만 쓴다.
const canRefract = !!navigator.userAgentData?.brands.some(b => b.brand === 'Chromium');
let count = 0;

export function lens(el, { bezel, power, blur }) {
  if (!canRefract) return;
  const id = `lens${count++}`, svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', 0); svg.setAttribute('height', 0); svg.setAttribute('aria-hidden', 'true'); svg.style.position = 'absolute';
  document.body.append(svg);
  const build = () => {
    const W = Math.round(el.offsetWidth), H = Math.round(el.offsetHeight);
    if (!W || !H) return;
    const r = Math.min(parseFloat(getComputedStyle(el).borderRadius) || 0, W / 2, H / 2);
    const w = Math.ceil(W / 2), h = Math.ceil(H / 2); // 굴절 지도는 매끄러워서 절반 크기로 충분하다
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'), px = ctx.createImageData(w, h);
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const dx = (x + .5) * W / w - W / 2, dy = (y + .5) * H / h - H / 2;
      const qx = Math.abs(dx) - (W / 2 - r), qy = Math.abs(dy) - (H / 2 - r);
      const ox = Math.max(qx, 0), oy = Math.max(qy, 0), len = Math.hypot(ox, oy);
      const depth = r - len - Math.min(Math.max(qx, qy), 0);
      const t = Math.max(0, Math.min(1, 1 - depth / bezel)), m = 1 - Math.sqrt(1 - t * t);
      let nx = 0, ny = 0;
      if (len) { nx = ox / len; ny = oy / len; } else if (qx > qy) nx = 1; else ny = 1;
      px.data[k] = 127.5 - 127.5 * nx * Math.sign(dx) * m;
      px.data[k + 1] = 127.5 - 127.5 * ny * Math.sign(dy) * m;
      px.data[k + 2] = 128; px.data[k + 3] = 255;
    }
    ctx.putImageData(px, 0, 0);
    // 색마다 굴절률을 조금 다르게 해서 가장자리에 옅은 무지개를 만든다
    const ch = ['1 0 0 0 0 0 0 0 0 0 0 0 0 0 0', '0 0 0 0 0 0 1 0 0 0 0 0 0 0 0', '0 0 0 0 0 0 0 0 0 0 0 0 1 0 0'];
    svg.innerHTML = `<filter id="${id}" x="0" y="0" width="${W}" height="${H}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB">
      <feImage href="${c.toDataURL()}" x="0" y="0" width="${W}" height="${H}" preserveAspectRatio="none" result="map"/>
      ${ch.map((m, i) => `<feDisplacementMap in="SourceGraphic" in2="map" scale="${power * (1 + i * .09)}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${m} 0 0 0 1 0" result="c${i}"/>`).join('')}
      <feBlend in="c0" in2="c1" mode="screen" result="rg"/><feBlend in="rg" in2="c2" mode="screen"/></filter>`;
    el.style.backdropFilter = `blur(${blur}px) url(#${id}) saturate(1.5)`;
  };
  new ResizeObserver(build).observe(el);
}
