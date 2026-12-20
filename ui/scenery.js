// Pixel landscapes. <canvas data-scene="night"></canvas> draws one and keeps it moving.
// canvas.scene.set('spring') dissolves into another. Add data-front for grass only, to lay over things.
// <i data-pix="lemon"></i> becomes a small pixel picture.
(() => {
  const SCENES = {
    spring: { sky: ['#74cdf6', '#96ddf7', '#b9eaf2', '#daf5e3', '#f3fbd4'], sun: '#fff6b5', cloud: '#ffffff', hills: ['#a9df93', '#74c772'], grass: ['#23803f', '#39a64f', '#66cc5d'], bloom: ['#ff7fb0', '#ffffff', '#ffd23f'], ink: '#0e3320', fx: 'petal', bit: ['#ffb3d1', '#ffffff'] },
    sunset: { sky: ['#ff7d8c', '#ff9885', '#ffb685', '#ffd294', '#ffeab0'], sun: '#fffbe0', cloud: '#ffe0c2', hills: ['#ea8a62', '#c9614f'], grass: ['#6d2c38', '#8f3d42', '#bb5a4c'], bloom: ['#ffd23f', '#fff0c9', '#ff7a42'], ink: '#3d0f22', fx: 'petal', bit: ['#c9472f', '#ffd23f'] },
    noon: { sky: ['#ffcf3f', '#ffd95f', '#ffe485', '#ffeeaa', '#fff8d2'], sun: '#ffffff', cloud: '#fffdf0', hills: ['#bcd95c', '#82c04c'], grass: ['#20733b', '#2f9447', '#5fbb4f'], bloom: ['#ee3340', '#ff5a52', '#ffffff'], ink: '#3a1120', fx: 'dust', bit: ['#ffffff', '#ff9c3a'] },
    dusk: { sky: ['#7f93ff', '#9fa9ff', '#c1bfff', '#e1d1ff', '#ffe0f0'], sun: '#fff3fb', cloud: '#f4eaff', hills: ['#8f8ce6', '#6a65cc'], grass: ['#2b2880', '#403da6', '#6662d6'], bloom: ['#ffd23f', '#ff8fc0', '#bfe3ff'], ink: '#13114a', fx: 'dust', bit: ['#ffffff', '#ffd23f'] },
    night: { sky: ['#0b0f33', '#121848', '#1b2560', '#293778', '#3d4f90'], sun: '#fff5c9', cloud: '#34458a', hills: ['#1d2b62', '#141f4c'], grass: ['#081228', '#10253a', '#1f4a55'], bloom: ['#8fb4ff', '#d9c8ff', '#6fe0d0'], ink: '#fff2c4', fx: 'fly', bit: ['#f6ff7a', '#d8ff5a'], stars: true },
    meadow: { sky: ['#4cc6bd', '#78d8c6', '#a5e6cd', '#cff2d2', '#effadb'], sun: '#fffde0', cloud: '#ffffff', hills: ['#93d37c', '#5db866'], grass: ['#14703d', '#25934a', '#57bd58'], bloom: ['#ffffff', '#ffd23f', '#ff9c3a'], ink: '#073832', fx: 'dust', bit: ['#ffffff', '#f6ffb0'] },
  };
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const rnd = seed => () => ((seed = Math.imul(seed ^ (seed >>> 15), 2246822519) + 0x9e3779b9 | 0, seed ^= seed >>> 13) >>> 0) / 4294967296;

  class Scene {
    constructor(c) {
      this.c = c; this.g = c.getContext('2d'); this.front = c.hasAttribute('data-front'); this.name = c.dataset.scene;
      this.mouse = -999; this.seen = true;
      new ResizeObserver(() => this.layout()).observe(c);
      new IntersectionObserver(([e]) => { this.seen = e.isIntersecting; }).observe(c);
      addEventListener('pointermove', e => { const b = c.getBoundingClientRect(); this.mouse = (e.clientX - b.left) / this.px; }, { passive: true });
    }
    layout() {
      const b = this.c.getBoundingClientRect(); if (!b.width) return;
      this.px = b.width > 700 ? 4 : 3;
      this.w = Math.ceil(b.width / this.px); this.h = Math.ceil(b.height / this.px);
      this.c.width = this.w; this.c.height = this.h;
      const r = rnd(7 + this.w), tall = this.front ? 8 : 11;
      this.blades = Array.from({ length: Math.ceil(this.w * (this.front ? 0.8 : 1.5)) }, () => ({ x: r() * this.w | 0, h: 3 + r() * tall | 0, c: r() * 3 | 0, p: r() * 6 }));
      this.blooms = Array.from({ length: Math.ceil(this.w / (this.front ? 34 : 15)) }, () => ({ x: r() * this.w | 0, h: (this.front ? 6 : 8) + r() * 8 | 0, c: r() * 3 | 0, p: r() * 6 }));
      this.clouds = [0.12, 0.5, 0.85].map((x, i) => ({ x: x * this.w, y: this.h * [0.14, 0.3, 0.09][i], s: [1, 0.7, 0.85][i] }));
      this.bits = Array.from({ length: Math.min(34, Math.ceil(this.w / 11)) }, () => ({ x: r() * this.w, y: r() * this.h, p: r() * 6, c: r() * 2 | 0, v: 0.5 + r() }));
      this.back = null; this.draw(this.t || 0);
    }
    set(name) {
      if (name === this.name || !SCENES[name]) return;
      if (this.w && !calm) { this.old = mk(this.w, this.h); this.old.getContext('2d').drawImage(this.c, 0, 0); this.fade = 0; }
      this.name = name; this.back = null; if (this.w) this.draw(this.t || 0);
    }
    paintBack() {
      const s = SCENES[this.name], { w, h } = this, c = mk(w, h), g = c.getContext('2d'), r = rnd(31);
      for (let y = 0; y < h; y++) {                              // sky: five colours, dithered where they meet
        const f = y / h * 5.2 - 0.2, i = Math.max(0, Math.min(4, Math.floor(f))), k = Math.max(0, (f - i - 0.62) / 0.38);
        g.fillStyle = s.sky[i]; g.fillRect(0, y, w, 1);
        if (k > 0 && i < 4) { g.fillStyle = s.sky[i + 1]; for (let x = 0; x < w; x++) if (BAYER[(y & 3) * 4 + (x & 3)] < k * 16) g.fillRect(x, y, 1, 1); }
      }
      if (s.stars) for (let i = 0; i < w * h / 260; i++) { g.fillStyle = r() > 0.7 ? '#fff5c9' : '#8ea4e8'; const x = r() * w | 0, y = r() * h * 0.65 | 0; g.fillRect(x, y, 1, 1); if (r() > 0.93) { g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); } }
      const R = Math.max(7, Math.min(w, h) * 0.1 | 0), cx = w * 0.84 | 0, cy = h * 0.24 | 0;
      for (let y = -R * 2; y <= R * 2; y++) for (let x = -R * 2; x <= R * 2; x++) {
        const d = Math.hypot(x, y) / R;
        if (d <= 1 || (d < 2 && BAYER[(y & 3) * 4 + (x & 3)] < (2 - d) * 6)) {
          if (s.stars && d <= 1 && Math.hypot(x - R * 0.45, y + R * 0.25) < R * 0.85) continue;     // crescent
          g.fillStyle = s.sun; g.globalAlpha = d <= 1 ? 1 : 0.45; g.fillRect(cx + x, cy + y, 1, 1);
        }
      }
      g.globalAlpha = 1;
      const hill = (base, amp, len, off, col, lip) => { for (let x = 0; x < w; x++) { const y = h * base - Math.sin(x / len + off) * amp - Math.sin(x / len * 2.3 + off * 2) * amp * 0.35 | 0; g.fillStyle = col; g.fillRect(x, y, 1, h); if (lip) for (let k = 0; k < 5; k++) if (BAYER[((y + k) & 3) * 4 + (x & 3)] > k * 3) { g.fillStyle = lip; g.fillRect(x, y + k, 1, 1); } } };
      hill(0.8, h * 0.06, w / 7 + 8, 1, s.hills[0], s.sky[4]);
      hill(0.89, h * 0.045, w / 11 + 6, 3, s.hills[1], s.hills[0]);
      return c;
    }
    draw(t) {
      this.t = t;
      const { g, w, h } = this, s = SCENES[this.name];
      g.clearRect(0, 0, w, h);
      if (!this.front) {
        g.drawImage(this.back ||= this.paintBack(), 0, 0);
        g.fillStyle = s.cloud;
        for (const c of this.clouds) {
          const x = ((c.x + t * 1.4 * c.s) % (w + 60)) - 40 | 0, y = c.y | 0, k = c.s;
          g.globalAlpha = 0.85;
          for (const [a, b, l, d] of [[0, 6, 34, 4], [5, 3, 22, 4], [10, 0, 11, 4], [3, 9, 26, 2]]) g.fillRect(x + a * k | 0, y + b * k | 0, l * k | 0, Math.ceil(d * k));
        }
        g.globalAlpha = 1;
      }
      const lean = (x, p, hh) => {
        const d = x - this.mouse, push = Math.abs(d) < 14 ? Math.sign(d || 1) * (14 - Math.abs(d)) * 0.3 : 0;
        return (Math.sin(t * 1.5 + p + x * 0.05) * 1.1 + push) * hh / 9;
      };
      for (const b of this.blades) {
        const dx = lean(b.x, b.p, b.h); g.fillStyle = s.grass[b.c];
        for (let i = 0; i < b.h; i++) g.fillRect(b.x + dx * (i / b.h) ** 2 + 0.5 | 0, h - 1 - i, i < b.h * 0.5 ? 2 : 1, 1);
      }
      for (const b of this.blooms) {
        const x = b.x + lean(b.x, b.p, b.h) + 0.5 | 0, y = h - b.h;
        g.fillStyle = s.grass[1]; g.fillRect(b.x, y + 1, 1, b.h);
        g.fillStyle = s.bloom[b.c]; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3);
        g.fillStyle = s.bloom[(b.c + 1) % 3]; g.fillRect(x, y, 1, 1);
      }
      if (!this.front) for (const b of this.bits) {
        const fly = s.fx === 'fly', x = ((b.x + t * (fly ? 0 : 3 * b.v) + Math.sin(t * b.v + b.p) * 6) % w + w) % w | 0;
        const y = (fly ? h * 0.45 + b.y * 0.5 + Math.sin(t * 0.7 * b.v + b.p) * 6 : ((b.y + t * (s.fx === 'petal' ? 5 : -2) * b.v) % h + h) % h) | 0;
        const a = fly ? Math.max(0, Math.sin(t * 1.6 * b.v + b.p * 3)) : 0.9;
        if (a < 0.05) continue;
        g.fillStyle = s.bit[b.c];
        if (fly) { g.globalAlpha = a * 0.25; g.fillRect(x - 1, y - 2, 3, 5); g.fillRect(x - 2, y - 1, 5, 3); }
        g.globalAlpha = a; g.fillRect(x, y, s.fx === 'petal' && Math.sin(t * 3 + b.p) > 0 ? 2 : 1, 1);
      }
      g.globalAlpha = 1;
      if (this.old) {                                            // dissolve the previous scene, dot by dot
        const k = Math.floor((this.fade += 0.055) * 16), o = this.old.getContext('2d');
        if (k >= 16) this.old = null;
        else {
          const m = mk(4, 4), mg = m.getContext('2d'); BAYER.forEach((v, i) => { if (v <= k) mg.fillRect(i & 3, i >> 2, 1, 1); });
          o.globalCompositeOperation = 'destination-out'; o.fillStyle = o.createPattern(m, 'repeat'); o.fillRect(0, 0, w, h);
          g.drawImage(this.old, 0, 0);
        }
      }
    }
  }

  const all = [];
  const start = c => { if (!c.scene) all.push(c.scene = new Scene(c)); return c.scene; };
  document.querySelectorAll('canvas[data-scene]').forEach(start);
  let last = -99;
  (function tick(now) {                                          // 20 pictures a second is plenty for pixels
    if (now - last > 48) { last = now; for (const s of all) if (s.w && s.seen && (!calm || s.old)) s.draw(now / 1000); }
    requestAnimationFrame(tick);
  })(performance.now());

  /* ---------- small pictures ---------- */
  const INKS = { k: '#1b1420', w: '#ffffff', r: '#ee3340', R: '#b81b2c', y: '#ffc42b', Y: '#ffe98a', o: '#f08a1c', g: '#3fb34b', G: '#1f8039', b: '#3056ff', B: '#9cc0ff', n: '#8a5a3c', N: '#d39c6b', e: '#d6e0ee', p: '#ff8fc0', s: '#8b98b0' };
  const PIX = {
    jar: ['...kkkkkkkk...', '..knnnnnnnnk..', '..kNNNNNNNNk..', '...kkkkkkkk...', '..kyyyyyyyyk..', '.kyYyyyyyyyok.', '.kYYyyyyyyyok.', '.kYywwwwwwyok.', '.kYwwwrrwwwok.', '.kYwwrrrrwwok.', '.kyywwrrwwyok.', '.kyyywwwwyyok.', '..koooooooook.', '...kkkkkkkkk..'],
    tomato: ['......kk......', '...kkkGGkkk...', '..kgGgGgGggk..', '.krrkgGgkrrrk.', 'krrrrkgkrrrrRk', 'krwwrrrrrrrrRk', 'krwrrrrrrrrrRk', 'krrrrrrrrrrrRk', 'krrrrrrrrrrRRk', '.krrrrrrrrRRk.', '.kRrrrrrrRRRk.', '..kkRRRRRRkk..', '....kkkkkk....'],
    lemon: ['.........kkk..', '....kkkkkgGGk.', '..kkyyyyykkk..', '.kyyYYyyyyyk..', '.kyYYyyyyyyok.', 'kyyYyyyyyyyok.', 'kyyyyyyyyyyok.', 'kyyyyyyyyyook.', '.kyyyyyyyook..', '.kkyyyyoookk..', '.koookkkkk....', '..kkk.........'],
    gate: ['..k...kk...k..', '.kNk.kNNk.kNk.', '.kNnkkNnkkNnk.', 'kkNnkkNnkkNnkk', 'kNNNNNNNNNNNNk', 'kkNnkkNnkkNnkk', '.kNnkkNnkkNnk.', '.kNnkkNnkkNnk.', 'kkNnkkNnkkNnkk', 'kNNNNNNNNNNNNk', 'kkNnkkNnkkNnkk', '.kkkkkkkkkkkk.'],
    file: ['.kkkkkkkk.....', '.kwwwwwwekk...', '.kwwwwwwekek..', '.kwrrrwwkkkk..', '.kwwwwwwwwek..', '.kwsssssswek..', '.kwwwwwwwwek..', '.kwsssssswek..', '.kwwwwwwwwek..', '.kwssssswwek..', '.kwwwwwwwwek..', '.keeeeeeeeek..', '.kkkkkkkkkkk..'],
    parcel: ['.kkkkkkkkkkkk.', 'kNNNNNyyNNNNNk', 'kNNNNNyyNNNNNk', 'kkkkkkyykkkkkk', 'kNnnnnyynnnnnk', 'kNnnnnyynnnnnk', 'kNnnnnnnnnnnnk', 'kNnnnnnnnwwnnk', 'kNnnnnnnnwwnnk', 'knnnnnnnnnnnnk', '.kkkkkkkkkkkk.'],
    photo: ['kkkkkkkkkkkkkk', 'kwwwwwwwwwwwwk', 'kwBBBBBBBBBBwk', 'kwBBBBBByyBBwk', 'kwBBBBBByyBBwk', 'kwBBgBBBBBBBwk', 'kwBgggBBgBBBwk', 'kwgggggggggBwk', 'kwggggggggggwk', 'kwwwwwwwwwwwwk', 'kkkkkkkkkkkkkk'],
    disk: ['kkkkkkkkkkkkk.', 'kbbeeeeesebbkk', 'kbbeeeeesebbbk', 'kbbeeeeesebbbk', 'kbbeeeeeeebbbk', 'kbbbbbbbbbbbbk', 'kbwwwwwwwwwwbk', 'kbwssssssswwbk', 'kbwwwwwwwwwwbk', 'kbwsssssswwwbk', 'kbwwwwwwwwwwbk', 'kkkkkkkkkkkkkk'],
    rain: ['.....kkkk.....', '...kkwwwwkk...', '..kwwwwwwwwk..', '.kwwwwwwwwwwk.', 'kwwwwwwwwwwwek', 'kewwwwwwwwweek', '.keeeeeeeeeek.', '..kkkkkkkkkk..', '..b...b...b...', '.b...b...b....', '....b...b...b.', '...b...b...b..'],
    letter: ['kkkkkkkkkkkkkk', 'kwewwwwwwwwewk', 'kwwewwwwwwewwk', 'kwwwewwwwewwwk', 'kwwwwerrewwwwk', 'kwwwerrrrewwwk', 'kwwewrrRrwewwk', 'kwewwwRRwwwewk', 'kewwwwwwwwwwek', 'keeeeeeeeeeeek', 'kkkkkkkkkkkkkk'],
    heart: ['..kkk...kkk...', '.krrrk.krrrk..', 'krwwrrkrrrrRk.', 'krwrrrrrrrrRk.', 'krrrrrrrrrrRk.', '.krrrrrrrrRk..', '..krrrrrrRk...', '...krrrrRk....', '....krrRk.....', '.....kRk......', '......k.......'],
  };
  function pix(el) {
    const rows = PIX[el.dataset.pix]; if (!rows) return;
    const c = mk(14, 14), g = c.getContext('2d'), top = (14 - rows.length) / 2 | 0;
    rows.forEach((r, y) => [...r].forEach((v, x) => { if (v !== '.') { g.fillStyle = INKS[v]; g.fillRect(x, y + top, 1, 1); } }));
    c.setAttribute('aria-hidden', 'true'); el.replaceChildren(c);
  }
  document.querySelectorAll('[data-pix]').forEach(pix);
  window.scenery = { scenes: SCENES, start, pix };
})();
