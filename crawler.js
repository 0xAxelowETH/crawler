/*! Crawler, MIT. Pixel insects that eat the text on your page. No dependencies.
 *
 *  await crawler.eat(el, { bug: 'ladybug' })   eat all of it; the text stays in the DOM, invisible
 *  await crawler.restore(el)                   grow it back
 *  crawler.clear(el)                           drop everything at once (call it before changing the text)
 *
 *  const meal = crawler.meal(el, { bug: 'caterpillar' })
 *  meal.to(0.4)   eat 40% and wait        meal.paused = true
 *
 *  bug       caterpillar | ants | ladybug | beetle | moth | hopper
 *  count     how many come                duration   seconds for the whole text
 *  size      CSS pixels per sprite pixel  squash     true lets people click bugs away
 */
(() => {
  if (typeof window === 'undefined' || window.crawler) return;

  const TAU = Math.PI * 2, TURNS = 32, S = 61, MID = 30;
  const { abs, cos, sin, min, max, round, hypot, atan2, random, sqrt, ceil, exp } = Math;
  const clamp = (v, a, b) => max(a, min(b, v));
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const INK = '#1b1420';

  /* ---------- sprites ----------
     A bug is a pile of lit ellipsoids, seen from above and facing right. Each is turned first and
     then drawn pixel by pixel, so pixels stay square and the light always comes from the top left.
     A ramp runs from outline to shine. */
  const RED = ['#5c0d1c', '#b81b2c', '#ee3340', '#ff7a66', '#ffe3d6'], COAL = ['#120d1a', '#1f182c', '#38294b', '#64528a', '#d5caf2'];
  const PITCH = ['#120d1a', '#120d1a', '#1f182c', '#3a2c4e', '#8d7bb5'];
  const BLUE = ['#0b1250', '#1a2cbd', '#3056ff', '#70a0ff', '#e0f2ff'], NAVY = ['#080d3d', '#111a6b', '#2034b5', '#4b70f2', '#c3d8ff'];
  const RUST = ['#43100c', '#96291b', '#d2452a', '#f88352', '#ffe0c4'], LEAF = ['#0d4021', '#1f8039', '#3fb34b', '#86de5e', '#eaffc6'];
  const LIME = ['#22551a', '#4b9d2b', '#83d43b', '#c0f464', '#fbffdc'], GOLD = ['#774507', '#da8a10', '#ffc42b', '#ffe472', '#fffce0'];
  const CORAL = ['#732010', '#cf4a26', '#ff7a42', '#ffac7a', '#ffeede'], FUR = ['#43261a', '#77452b', '#a66a43', '#d39c6b', '#f9dfb9'];
  const spot = (x, y, sx, sy, r) => hypot(x - sx, abs(y) - sy) <= r;
  const wings = (edge, main, inner, eye) => {
    const paint = (x, y, q, p) => {
      const d = hypot(x - p.x, abs(y) - p.y - 1);
      return q > 0.8 ? edge[q > 0.9 && (x + abs(y) & 2) ? 4 : 1] : d < 1.6 ? COAL[1] : d < 3.2 ? eye[3] : d < 4.3 ? edge[1] : q > 0.5 ? main[3] : abs(y) < 7 ? inner[2] : main[2];
    };
    return [{ x: -6, y: 8, rx: 8, ry: 7.5, tone: edge, paint, wing: true }, { x: 4, y: 10.5, rx: 9.5, ry: 9.5, tone: edge, paint, wing: true }];
  };
  const body = { x: -1, y: 0, rx: 11, ry: 3.3, tone: FUR, mark: x => (x < 2 && (round(x) & 3) === 0 ? GOLD : null) };
  const FLAP = [1, 0.74, 0.42, 0.74];
  const BUGS = {
    ants: {
      nose: 13, scale: 0.42, count: 12, duration: 6, legs: [[-3, 3], [-1, 3], [1, 3]], reach: 8, feel: [11, 2, 4],
      parts: [{ x: -10, y: 0, rx: 7.5, ry: 5.6, tone: RUST, mark: x => (abs(x + 11) < 1 || abs(x + 14.5) < 0.8 ? CORAL : null) },
        { x: -1.5, y: 0, rx: 4, ry: 3, tone: RUST }, { x: 7, y: 0, rx: 6, ry: 5.6, tone: RUST }],
      eyes: [8.6, 3.4, 2.9],
    },
    ladybug: {
      nose: 15, scale: 1, count: 3, duration: 5, legs: [[-6, 8], [0, 9], [5, 7]], reach: 5.5, feel: [14, 2, 5],
      parts: [{ x: 9.5, y: 0, rx: 5.5, ry: 6.8, tone: COAL },
        { x: -2, y: 0, rx: 11.5, ry: 11, tone: RED, mark: (x, y) => (abs(y) < 0.8 || spot(x, y, -1, 5.6, 2.5) || spot(x, y, -8, 4, 2) || spot(x, y, 5, 4.2, 1.8) ? PITCH : null) }],
      eyes: [11.5, 4.2, 3.3],
    },
    beetle: {
      nose: 21, scale: 1, count: 1, duration: 6, legs: [[-9, 9], [-1, 10], [8, 8]], reach: 6, feel: [16, 3, 4],
      parts: [{ x: 18.5, y: 0, rx: 4.5, ry: 1.8, tone: GOLD }, { x: 13.5, y: 0, rx: 4.5, ry: 5, tone: NAVY },
        { x: -4, y: 0, rx: 13, ry: 11.5, tone: BLUE, mark: (x, y) => (abs(y) < 0.8 ? NAVY : abs(abs(y) - 5.5) < 0.6 && x < 4 && x > -13 ? NAVY : null) },
        { x: 8, y: 0, rx: 5.8, ry: 9, tone: NAVY }],
      eyes: [14, 4.4, 3.1],
    },
    moth: {
      nose: 14, scale: 1, count: 2, duration: 5, flap: FLAP, feather: true, feel: [12, 2, 6],
      parts: [...wings(FUR, ['', '', '#f7d9a6', '#fff0cf'], CORAL, GOLD), body, { x: 10, y: 0, rx: 4.4, ry: 4.6, tone: FUR }],
      eyes: [11.2, 3.2, 2.9],
    },
    butterfly: {
      nose: 14, scale: 1, count: 1, duration: 5, flap: FLAP, feel: [12, 1, 7],
      parts: [...wings(COAL, ['', '', '#ff5aa5', '#ff97c8'], GOLD, GOLD), { ...body, tone: COAL }, { x: 10, y: 0, rx: 4, ry: 4.2, tone: COAL }],
      eyes: [11.2, 3.2, 2.9],
    },
    hopper: {
      nose: 17, scale: 1, count: 2, duration: 5, legs: [[3, 4], [8, 4]], reach: 6, feel: [14, 2, 8], thigh: true,
      parts: [{ x: 11.5, y: 0, rx: 5.6, ry: 5.6, tone: LEAF },
        { x: -3, y: 0, rx: 14.5, ry: 5, tone: LEAF, mark: (x, y) => (abs(y) < 0.7 ? LIME : abs(abs(y) - 3) < 0.6 && x < 4 ? LIME : null) }],
      eyes: [12.8, 4, 3.3],
    },
    caterpillar: { nose: 8, scale: 1, count: 1, duration: 7 },
  };

  const cache = new Map();
  const canvasOf = (w, h) => Object.assign(document.createElement('canvas'), { width: max(1, w), height: max(1, h) });
  const keep = (key, make) => cache.get(key) || (cache.set(key, make()), cache.get(key));

  // Returns the picture plus its shadow, a one-colour copy.
  function bake(px, size) {
    const c = canvasOf(size, size), g = c.getContext('2d'); c.dark = canvasOf(size, size);
    const s = c.dark.getContext('2d'); s.fillStyle = INK;
    px.forEach((col, i) => { if (col) { const x = i % size, y = i / size | 0; g.fillStyle = col; g.fillRect(x, y, 1, 1); s.fillRect(x, y, 1, 1); } });
    return c;
  }
  // Light a point of an ellipsoid; the small step on odd pixels softens the edge between two tones.
  function lit(nx, ny, q, tone, odd) {
    const l = -0.46 * nx - 0.6 * ny + 0.65 * sqrt(max(0, 1 - q)) + (odd ? 0.022 : -0.022);
    return tone[l > 0.96 ? 4 : l > 0.7 ? 3 : l > 0.2 ? 2 : 1];
  }
  function rim(px, edge, size) {
    const add = [];
    for (let i = 0; i < size * size; i++) if (!px[i]) { const n = [i + 1, i - 1, i - size, i + size].find(j => px[j]); if (n !== undefined) add.push([i, edge[n]]); }
    for (const [i, c] of add) px[i] = c;
  }

  function sprite(kind, frame, angle) {
    const turn = ((round(angle / TAU * TURNS) % TURNS) + TURNS) % TURNS;
    return keep(`${kind}/${frame}/${turn}`, () => {
      const b = BUGS[kind], px = new Array(S * S).fill(null), edge = [], a = turn / TURNS * TAU, c = cos(a), s = sin(a);
      const flap = b.flap ? b.flap[frame] : 1, leap = b.thigh && frame === 3;
      const parts = b.parts.flatMap(p => (p.wing ? [p, { ...p, flip: true }] : [p]));
      if (b.thigh) for (const flip of [false, true]) parts.unshift({ x: leap ? -11 : -5, y: leap ? 5 : 6.5, rx: 8.5, ry: 2.7, lean: leap ? 0.1 : -0.3, tone: LIME, flip });
      for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
        const u = (x - MID) * c + (y - MID) * s, v = (y - MID) * c - (x - MID) * s;
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i], side = p.flip ? -1 : 1, vv = p.wing ? v * side / flap : v * side;
          let du = u - p.x, dv = vv - p.y;
          if (p.lean) [du, dv] = [du * cos(p.lean) + dv * sin(p.lean), dv * cos(p.lean) - du * sin(p.lean)];
          const nu = du / p.rx, nv = dv / p.ry, q = nu * nu + nv * nv;
          if (q > 1) continue;
          const w = nv * side, tone = p.mark?.(u, v) || p.tone;
          px[y * S + x] = p.paint ? p.paint(u, vv, q, p) : lit(nu * c - w * s, nu * s + w * c, q, tone, x + y & 1);
          edge[y * S + x] = p.tone[0];
          break;
        }
      }
      rim(px, edge, S);
      const dot = (u, v, col, over) => { const at = round(MID + u * s + v * c) * S + round(MID + u * c - v * s); if (over || !px[at]) px[at] = col; };
      const line = (u0, v0, u1, v1, col) => { const n = ceil(hypot(u1 - u0, v1 - v0) * 1.5); for (let i = 0; i <= n; i++) dot(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n, col); };
      const dark = kind === 'hopper' ? LEAF : kind === 'ants' ? RUST : COAL;
      for (const side of [-1, 1]) {
        (b.legs || []).forEach(([x, y], n) => {
          const lean = (n - (b.legs.length - 1) / 2) * 2, swing = sin(frame / 4 * TAU + (n % 2 ? Math.PI : 0) + (side > 0 ? Math.PI : 0)) * 2.6;
          const kx = x + lean + swing * 0.5, ky = side * (y + b.reach * 0.6), fx = x + lean * 2 + swing, fy = side * (y + b.reach);
          for (const w of [0, 0.8, 1.6]) { line(x + w, side * (y - 2), kx + w, ky, dark[w === 0.8 ? 2 : 0]); if (w < 1.6) line(kx + w, ky, fx + w, fy, dark[0]); }
          dot(fx + 2, fy, dark[0]);
        });
        if (b.thigh) for (const w of [0, 0.8]) line(leap ? -19 : -12, side * (leap ? 6 + w : 9 + w), leap ? -27 : 0, side * (leap ? 8 + w : 12 + w), LEAF[0]);
        const [fx, fy, len] = b.feel, tx = fx + len, ty = side * (fy + len * 0.8);
        line(fx, side * fy, tx, ty, dark[0]); dot(tx, ty, dark[1], true); dot(tx + 1, ty, dark[0]); dot(tx, ty + side, dark[0]);
        if (b.feather) for (let i = 1; i < 4; i++) { const u = fx + len * i / 3, v = side * (fy + len * 0.8 * i / 3); line(u, v, u - 2, v + side * 2, dark[2]); }
        const [ex, ey, er] = b.eyes;             // big eyes, looking ahead, with a glint
        for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
          const u = (x - MID) * c + (y - MID) * s - ex, v = (y - MID) * c - (x - MID) * s - side * ey, d = hypot(u, v), i = y * S + x;
          if (d <= er + 0.9 && d > er && px[i]) px[i] = COAL[0];
          if (d <= er) px[i] = hypot(u - 0.9, v) <= er * 0.6 ? COAL[0] : '#fff';
        }
        const gx = round(MID + (ex + 0.9) * c - side * ey * s - 0.9), gy = round(MID + (ex + 0.9) * s + side * ey * c - 0.9);
        px[gy * S + gx] = '#fff';
      }
      return bake(px, S);
    });
  }

  // A lit ball: caterpillar segments and the beetle's cargo.
  function globe(r, tone, mark, key) {
    return keep(`globe/${r}/${key}`, () => {
      const n = r * 2 + 3, m = r + 1, px = new Array(n * n).fill(null), edge = [];
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const u = (x - m) / (r + 0.3), v = (y - m) / (r + 0.3), q = u * u + v * v;
        if (q <= 1) { px[y * n + x] = lit(u, v, q, mark?.(x - m, y - m) || tone, x + y & 1); edge[y * n + x] = tone[0]; }
      }
      rim(px, edge, n);
      return bake(px, n);
    });
  }
  const tint = color => [['#000', 55], ['#000', 25], ['#fff', 0], ['#fff', 22], ['#fff', 55]].map(([to, n]) => `color-mix(in srgb, ${color}, ${to} ${n}%)`);

  /* ---------- bugs ----------
     (x, y) is always the mouth. The body is drawn behind it. */
  class Bug {
    constructor(meal, kind, n, of) {
      Object.assign(this, { m: meal, kind, n, of, walked: 0, wait: n * (kind === 'ants' ? 0.16 : 0.3), chew: 0, vx: 0, vy: 0, seed: random() * 9 });
      const fine = meal.d > 1 ? 2 : 1;                 // whole screen pixels only
      this.k = max(1, round(meal.k * BUGS[kind].scale * fine) / fine);
      const left = kind !== 'ants' && n % 2 === 0;
      this.x = left ? -6 * this.k : meal.W + 6 * this.k;
      this.y = clamp(meal.nest.y + (kind === 'ants' ? 0 : (random() - 0.5) * meal.H * 0.5), 10, meal.H - 10);
      this.a = left ? 0 : Math.PI;
      if (kind === 'caterpillar') this.path = [];
    }
    walk(tx, ty, speed, dt) {
      const dx = tx - this.x, dy = ty - this.y, d = hypot(dx, dy);
      if (d < 0.5) return 0;
      const go = min(d, speed * dt), to = atan2(dy, dx);
      this.x += dx / d * go; this.y += dy / d * go; this.walked += go;
      if (d > this.k * 2) this.a += atan2(sin(to - this.a), cos(to - this.a)) * (1 - exp(-dt * 11));
      return d - go;
    }
    food(far) {
      const { m } = this;
      if (this.t?.on && this.tLife-- > 0) return this.t;
      let best = null, low = Infinity;
      const lane = this.of > 1 ? (this.n + 0.5) / this.of * m.W : 0;
      for (const c of m.cells) {
        if (!c.on) continue;
        const cost = far ? random() * 400 + abs(hypot(c.x - this.x, c.y - this.y) - m.font * 1.1)
          : hypot(c.x - this.x, c.y - this.y) + abs(c.x - lane) * (this.of > 1 ? 0.25 : 0.4);
        if (cost < low) { low = cost; best = c; }
      }
      this.tLife = 14;
      return this.t = best;
    }
    step(dt) {
      if ((this.wait -= dt) > 0) return;
      const { m } = this;
      if (this.leaving || m.over) return this.leave(dt);
      this[{ ants: 'haul', moth: 'flutter', hopper: 'hop' }[this.kind] || 'graze'](dt);
      if (this.path) {
        const p = this.path[0];
        if (!p || hypot(p.x - this.x, p.y - this.y) > 2) this.path.unshift({ x: this.x, y: this.y });
        this.path.length = min(this.path.length, 260);
      }
    }
    graze(dt) {
      const { m } = this;
      const t = m.hungry() && this.food();
      if (!t) { this.chew = 0; return; }
      const r = this.kind === 'beetle' ? max(m.r * 0.9, this.ball()) : m.r;
      const d = this.walk(t.x, t.y, m.r * 7 * m.boost * (m.near(this, r * 1.6) ? 1 : 1.8), dt);
      this.chew -= dt;
      if (d < r && this.chew <= 0) { m.bite(this.x, this.y, r); this.chew = 0.055; }
    }
    ball() { return clamp(this.m.font * 0.36 * sqrt(this.m.eaten / this.m.cells.length || 0), this.k * 5, this.m.font * 0.36); }
    haul(dt) {
      const { m } = this, v = clamp(m.W * 3.4 / m.T, 90, 620) * m.boost;
      const wob = sin(this.walked / (this.k * 9) + this.seed) * this.k * 2;
      if (this.load) {
        if (this.walk(m.nest.x, m.nest.y + wob, v, dt) < this.k * 5) { this.load = null; if (!m.hungry()) this.gone = m.eaten >= m.cells.length; }
        return;
      }
      if (!m.hungry()) { if (m.eaten) this.walk(m.nest.x - this.k * (12 + this.n * 14) % m.W, m.nest.y + wob, v * 0.3, dt); return; }
      if (!this.t?.on) {
        let low = Infinity;                       // a few random cells, then the one nearest the nest
        const on = m.cells.filter(c => c.on);
        for (let i = 0; i < 10; i++) { const c = on[random() * on.length | 0], d = hypot(c.x - m.nest.x, c.y - m.nest.y); if (d < low) { low = d; this.t = c; } }
      }
      if (this.walk(this.t.x, this.t.y + wob * 0.4, v, dt) < this.k * 3) {
        this.load = m.cut(this.t, ceil(m.cells.length / (this.of * 2.6)));
        this.t = null;
      }
    }
    flutter(dt) {
      const { m } = this, t = m.hungry() && this.food();
      const tx = t ? t.x : m.W / 2 + cos(m.time * 1.3 + this.seed) * m.W * 0.3, ty = t ? t.y : m.H * 0.3 + sin(m.time * 2 + this.seed) * 20;
      const dx = tx - this.x, dy = ty - this.y, d = hypot(dx, dy) || 1, v = m.r * 9 * m.boost * min(1, 0.25 + d / (m.r * 3)), pull = min(1, dt * 9);
      this.vx += (dx / d * v - this.vx) * pull; this.vy += (dy / d * v + sin(m.time * 9 + this.seed) * 30 - this.vy) * pull;
      this.x += this.vx * dt; this.y += this.vy * dt; this.walked += dt * this.k * 70;
      const to = atan2(this.vy, this.vx);
      this.a += atan2(sin(to - this.a), cos(to - this.a)) * min(1, dt * 6);
      this.chew -= dt;
      if (t && d < m.r * 1.4 && this.chew <= 0) { m.bite(this.x, this.y, m.r * 1.15); this.chew = 0.09; }
    }
    hop(dt) {
      const { m } = this;
      if (this.air) {
        const j = this.air; j.t += dt * m.boost;
        const p = min(1, j.t / j.T);
        this.x = j.x + (j.tx - j.x) * p; this.y = j.y + (j.ty - j.y) * p;
        this.up = 4 * p * (1 - p) * m.font * 0.7;
        if (p === 1) { this.air = null; this.up = 0; this.chew = 0.07; this.bites = 3; m.bite(this.x, this.y, m.r * 1.5); }
        return;
      }
      if (!m.hungry()) return;
      if (this.bites > 0) {
        if ((this.chew -= dt * m.boost) <= 0) {
          this.bites--; this.chew = 0.08; this.t = null;
          const c = this.food();
          if (c && hypot(c.x - this.x, c.y - this.y) < m.r * 4) { this.walk(c.x, c.y, 1e4, 1); m.bite(c.x, c.y, m.r * 1.3); } else this.bites = 0;
        }
        return;
      }
      this.t = null;
      const t = this.food(true);
      if (t) { this.a = atan2(t.y - this.y, t.x - this.x); this.air = { x: this.x, y: this.y, tx: t.x, ty: t.y, t: 0, T: 0.3 }; }
    }
    leave(dt) {
      const { m } = this;
      if (this.kind === 'caterpillar' && m.over && !this.leaving) {   // fed up: turns into a butterfly
        this.full = (this.full || 0) + dt;
        if (this.full < 0.45) return;
        for (let i = 0; i < 22; i++) m.crumb(this.x, this.y, i % 2 ? LIME[2] : GOLD[2], 1.5);
        this.kind = 'butterfly'; this.path = null; this.a = -1.2; this.vx = 40; this.vy = -60;
      }
      this.leaving = true;
      if (BUGS[this.kind].flap) {
        this.vx += (sin(m.time * 5 + this.seed) * 160 - this.vx) * dt * 4; this.vy += (-260 - this.vy) * dt * 3;
        this.x += this.vx * dt; this.y += this.vy * dt; this.walked += dt * this.k * 80;
        this.a += (atan2(this.vy, this.vx) - this.a) * min(1, dt * 5);
        this.gone = this.y < -34 * this.k;
        return;
      }
      this.up = 0; this.air = null;
      const right = this.kind === 'ants' || this.x > m.W / 2, out = 48 * this.k + (this.path ? 60 * this.k : 0);
      this.walk(right ? m.W + out : -out, this.kind === 'ants' ? m.nest.y : this.y, clamp(m.W * 0.9, 220, 900), dt);
      this.gone = this.x < 4 - out || this.x > m.W + out - 4;
      if (this.path) { this.path.unshift({ x: this.x, y: this.y }); this.path.length = min(this.path.length, 260); }
    }
    draw(g) {
      const { k, m } = this;
      const put = (c, x, y, sx = 2, sy = 3) => {       // shadow first, then the picture
        const w = c.width * k, X = round(x - w / 2), Y = round(y - w / 2);
        g.globalAlpha = 0.2; g.drawImage(c.dark, X + sx * k, Y + sy * k, w, w); g.globalAlpha = 1;
        g.drawImage(c, X, Y, w, w);
      };
      if (this.path) return this.crawl(g, put);
      const b = BUGS[this.kind], frame = (this.walked / (k * 4) | 0) % 4, up = (this.up || 0) + (b.flap ? k * 5 : 0);
      let back = b.nose * k;
      if (this.kind === 'beetle') {
        const R = this.ball();
        this.tone ||= tint(m.color);
        put(globe(max(3, round(R / k)), this.tone, null, m.color), this.x, this.y);
        g.fillStyle = this.tone[4];                    // specks that show the ball rolling
        for (let i = 0; i < 7; i++) {
          const p = this.walked / R + i * 0.9, q = sin(p) * R * 0.72, w = ((i * 2) % 5 - 2) * R * 0.28;
          if (cos(p) > 0.1) g.fillRect(round(this.x + cos(this.a) * q - sin(this.a) * w), round(this.y + sin(this.a) * q + cos(this.a) * w), k, k);
        }
        back += R;
      }
      const x = this.x - cos(this.a) * back, y = this.y - sin(this.a) * back;
      put(sprite(this.kind, this.air ? 3 : this.kind === 'hopper' ? (frame === 3 ? 1 : frame) : frame, this.a), x, y - up, 2 + up / k * 0.4, 3 + up / k);
      if (this.load) {
        const h = m.cell;
        this.tone ||= tint(m.color);
        g.fillStyle = this.tone[0]; for (const c of this.load) g.fillRect(round(this.x + c.dx), round(this.y + c.dy), h, h);
        g.fillStyle = m.color; for (const c of this.load) g.fillRect(round(this.x + c.dx), round(this.y + c.dy - k * 2), h, h);
      }
    }
    crawl(g, put) {
      const { k, m, path } = this, n = 4 + round(6 * m.eaten / (m.cells.length || 1)), gap = k * 8 * (1 + 0.16 * sin(this.walked / (k * 8)));
      const spots = []; let left = gap * 1.1, px = this.x, py = this.y;
      for (const p of path) {
        let d = hypot(p.x - px, p.y - py);
        while (d >= left && d > 0 && spots.length < n) { px += (p.x - px) * left / d; py += (p.y - py) * left / d; spots.push({ x: px, y: py }); d -= left; left = gap; }
        left -= d; px = p.x; py = p.y;
        if (spots.length >= n) break;
      }
      for (let i = spots.length - 1; i >= 0; i--) {
        const s = spots[i], lift = max(0, sin(this.walked / (k * 8) - i * 0.9)) * k * 2.5, r = i === spots.length - 1 ? 5 : i === spots.length - 2 ? 6 : 7;
        g.fillStyle = CORAL[1];
        for (const f of [-3, 2]) { g.fillRect(round(s.x + f * k), round(s.y - lift + k * (r - 1)), k * 2, k * 3); }
        const gold = i % 3 === 1;
        put(globe(r, gold ? GOLD : LIME, (x, y) => (hypot(x + (gold ? 0 : 1), y + 1) < 1.9 ? (gold ? CORAL : GOLD) : null), gold ? 'gold' : 'lime'), s.x, s.y - lift, 1, 3 + lift / k);
      }
      const f = cos(this.a) >= 0 ? 1 : -1, x = round(this.x), y = round(this.y), open = m.hungry() && sin(m.time * 26) > 0;
      const box = (u, v, w, h, c) => { g.fillStyle = c; g.fillRect(x + (f > 0 ? u : -u - w) * k, y + v * k, w * k, h * k); };
      for (const u of [-4, 3]) { box(u, -14, 1, 5, COAL[0]); box(u - 1, -16, 3, 3, COAL[0]); box(u, -15, 1, 1, GOLD[2]); }
      put(globe(9, CORAL, null, 'head'), x, y);
      for (const u of [-2, 4]) {
        box(u, -6, 4, 7, '#fff'); box(u + 1, -5, 3, 5, COAL[0]); box(u + (f > 0 ? 1 : 2), -5, 2, 2, '#fff');
      }
      box(-5, 2, 3, 2, '#ff9fb4'); if (open) { box(0, 3, 6, 5, COAL[0]); box(1, 5, 4, 2, '#ff6f87'); } else { box(0, 3, 1, 1, COAL[0]); box(1, 4, 4, 1, COAL[0]); box(5, 3, 1, 1, COAL[0]); }
    }
  }

  /* ---------- one meal: one element, its letters and its guests ---------- */
  const tables = new WeakMap(), busy = new Set();

  class Meal {
    constructor(el, o) {
      this.el = el; this.o = o; this.kind = BUGS[o.bug] ? o.bug : 'ladybug';
      this.bugs = []; this.bits = []; this.splats = []; this.cells = [];
      Object.assign(this, { goal: 0, eaten: 0, time: 0, since: 0, boost: 1, paused: false });
      this.done = new Promise(r => { this.finish = r; });
      this.ready = document.fonts.ready.then(() => { if (!this.dead) this.measure(); });
      this.ro = new ResizeObserver(() => {
        if (!this.cells.length || this.el.offsetWidth === this.ow) return;
        const ate = this.eaten === this.cells.length || this.goal === 1;   // the layout moved: settle at once
        this.stop(); if (ate) this.vanish(); else this.show();
      });
      this.ro.observe(el);
    }

    measure() {
      const { el } = this, css = getComputedStyle(el), doc = document.documentElement;
      if (css.position === 'static') el.style.position = 'relative';
      if (css.display === 'inline') el.style.display = 'inline-block';
      const box = el.getBoundingClientRect(), room = this.o.pad ?? 80;
      this.ow = el.offsetWidth;
      this.color = css.color; this.font = parseFloat(css.fontSize);
      // The canvas may reach past the element but never past the page, or it would add scrollbars.
      const L = round(clamp(box.left, 0, room)), R = round(clamp(doc.clientWidth - box.right, 0, room));
      const T = round(clamp(box.top + scrollY, 0, room)), B = round(clamp(doc.scrollHeight - box.bottom - scrollY, 0, room));
      this.W = box.width + L + R; this.H = box.height + T + B; this.L = L; this.T0 = T;
      const d = this.d = min(devicePixelRatio || 1, 2);
      this.full = canvasOf(ceil(this.W * d), ceil(this.H * d)); this.left = canvasOf(this.full.width, this.full.height);
      this.view ||= Object.assign(document.createElement('canvas'), { ariaHidden: 'true' });
      this.view.width = this.full.width; this.view.height = this.full.height;
      this.view.style.cssText = `position:absolute;left:${-L - el.clientLeft}px;top:${-T - el.clientTop}px;width:${this.W}px;height:${this.H}px;max-width:none;pointer-events:none;z-index:5`;

      // Copy every letter, at the exact place the browser put it.
      const g = this.full.getContext('2d', { willReadFrequently: true }), range = document.createRange();
      g.setTransform(d, 0, 0, d, 0, 0);
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      for (let node; (node = walk.nextNode());) {
        const s = getComputedStyle(node.parentElement);
        g.font = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`; g.fillStyle = s.color;
        const rise = g.measureText('x').fontBoundingBoxAscent;
        let at = 0;
        for (const ch of node.data) {
          range.setStart(node, at); range.setEnd(node, at += ch.length);
          const r = ch.trim() && range.getClientRects()[0];
          if (!r) continue;
          const c = s.textTransform === 'uppercase' ? ch.toUpperCase() : s.textTransform === 'lowercase' ? ch.toLowerCase() : ch;
          g.fillText(c, r.left - box.left + L, r.top - box.top + T + rise);
        }
      }
      this.left.getContext('2d').drawImage(this.full, 0, 0);

      // Cut the ink into square cells. Cells are what gets eaten.
      const cell = this.cell = clamp(round(this.font / 20), 2, 7), { data, width, height } = g.getImageData(0, 0, this.full.width, this.full.height);
      const cols = ceil(this.W / cell), marks = new Uint8Array(cols * ceil(this.H / cell + 1));
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++)
        if (data[(y * width + x) * 4 + 3] > 24) marks[(y / d / cell | 0) * cols + (x / d / cell | 0)] = 1;
      this.cells = [];
      marks.forEach((v, i) => { if (v) this.cells.push({ x: (i % cols + 0.5) * cell, y: ((i / cols | 0) + 0.5) * cell, on: true }); });
      this.eaten = 0;

      this.k = this.o.size || clamp(this.font / 75 + 0.75, 1, 4);
      this.nest = { x: this.W + 6, y: T + box.height * 0.72 };
      const guests = this.guests = this.o.count || BUGS[this.kind].count;
      this.T = this.o.duration || BUGS[this.kind].duration;
      this.r = clamp(sqrt(this.cells.length * cell * cell / (this.T * 7 * guests)) * 1.15, cell * 1.3, this.font * 0.45);
    }

    hide() { this.el.style.webkitTextFillColor = 'transparent'; if (!this.view.isConnected) this.el.append(this.view); }
    show() { this.el.style.webkitTextFillColor = ''; delete this.el.dataset.eaten; this.view?.remove(); }
    vanish() { this.el.style.webkitTextFillColor = 'transparent'; this.el.dataset.eaten = ''; this.view?.remove(); this.eaten = this.cells.length; this.finish(); }
    stop() { busy.delete(this); this.bugs = []; this.bits = []; this.splats = []; this.growing = null; }
    hungry() { return !this.paused && !this.growing && this.eaten < this.cells.length * this.goal; }
    near(p, r) { return this.cells.some(c => c.on && hypot(c.x - p.x, c.y - p.y) < r); }

    async to(goal) {
      await this.ready;
      if (this.dead || 'eaten' in this.el.dataset) return this.finish();
      this.goal = clamp(goal, 0, 1);
      if (!this.cells.length) return this.finish();
      if (calm.matches) { if (this.goal === 1) this.vanish(); return; }
      this.growing = null; this.over = false;
      this.hide(); this.paint();
      if (!this.bugs.some(b => !b.leaving) && this.o.bugs !== false) this.invite();
      busy.add(this); run();
      return this.done;
    }
    invite() { for (let i = 0; i < this.guests; i++) this.spawn(this.kind, i, this.guests); }
    spawn(kind, n = this.bugs.length, of = max(n + 1, this.guests)) {
      const b = new Bug(this, kind, n, of); this.bugs.push(b); busy.add(this); run(); return b;
    }

    async restore(seconds = 0.8) {
      await this.ready;
      if (this.dead) return;
      const all = 'eaten' in this.el.dataset;
      this.goal = 0; this.over = false; this.done = new Promise(r => { this.finish = r; });
      if (calm.matches || !this.cells.length) { this.stop(); this.show(); return; }
      if (all) {
        delete this.el.dataset.eaten; this.measure();
        this.left.getContext('2d').clearRect(0, 0, this.left.width, this.left.height);
        for (const c of this.cells) c.on = false;
        this.eaten = this.cells.length;
      }
      for (const b of this.bugs) b.leaving = true;
      const off = this.cells.filter(c => !c.on).map(c => ({ c, at: (c.x / this.W * 0.7 + random() * 0.3) * seconds })).sort((a, b) => a.at - b.at);
      this.hide(); this.paint();
      return new Promise(r => { this.growing = { off, t: 0, r }; busy.add(this); run(); });
    }

    rect(g, c, fn) {
      const { d, cell } = this, h = cell / 2, x = round((c.x - h) * d), y = round((c.y - h) * d);
      fn.call(g, x, y, round((c.x + h) * d) - x, round((c.y + h) * d) - y);
    }
    drop(c) { c.on = false; this.eaten++; this.rect(this.left.getContext('2d'), c, CanvasRenderingContext2D.prototype.clearRect); }
    bite(x, y, r) {
      let n = 0;
      for (const c of this.cells) if (c.on && hypot(c.x - x, c.y - y) < r) { this.drop(c); if (n++ % 4 === 0) this.crumb(c.x, c.y); }
      return n;
    }
    cut(from, n) {
      const near = this.cells.filter(c => c.on).map(c => ({ c, d: hypot(c.x - from.x, c.y - from.y) })).sort((a, b) => a.d - b.d).slice(0, n);
      const h = this.cell / 2;
      return near.map(({ c }) => { this.drop(c); return { dx: c.x - from.x - h, dy: c.y - from.y - h }; });
    }
    crumb(x, y, color = this.color, force = 1) {
      if (this.bits.length < 160) this.bits.push({ x, y, vx: (random() - 0.5) * 130 * force, vy: -random() * 130 * force, life: 0.4 + random() * 0.4, color });
    }

    /** Squash the bug at a point on screen. Returns its kind, or undefined. */
    hit(clientX, clientY) {
      if (!this.view?.isConnected) return;
      const box = this.view.getBoundingClientRect(), x = clientX - box.left, y = clientY - box.top;
      const b = this.bugs.find(q => {
        const back = BUGS[q.kind].nose * q.k;
        return hypot(q.x - cos(q.a) * back - x, q.y - sin(q.a) * back - y - (q.up || 0)) < max(22, q.k * 18);
      });
      if (!b) return;
      this.bugs.splice(this.bugs.indexOf(b), 1);
      const color = { ants: '#c8452c', ladybug: '#ff3b30', beetle: '#1f3dff', moth: '#f08c3a', hopper: '#3fb950' }[b.kind] || '#7ddc3a';
      this.splats.push({ life: 1.3, color, k: b.k, px: Array.from({ length: 34 }, () => { const a = random() * TAU, r = random() ** 1.5 * 11; return [cos(a) * r | 0, sin(a) * r | 0]; }), x, y });
      for (let i = 0; i < 10; i++) this.crumb(x, y, color, 1.6);
      this.o.onsquash?.(b.kind);
      if (!this.bugs.length && this.o.respawn !== false) this.late = 1.1;
      return b.kind;
    }

    step(dt) {
      this.time += dt;
      if (this.hungry()) {
        this.since += dt;
        const should = this.cells.length * min(1, this.since / this.T);
        this.boost = 1 + clamp((should - this.eaten) / this.cells.length * 7, 0, 3) + max(0, this.since - this.T * 1.2) * 1.5;
      }
      if (this.late && (this.late -= dt) <= 0) { this.late = 0; if (this.hungry()) this.invite(); }
      if (!this.paused) for (const b of this.bugs) b.step(dt);
      this.bugs = this.bugs.filter(b => !b.gone);
      for (const q of this.bits) { q.vy += 620 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt; }
      this.bits = this.bits.filter(q => q.life > 0);
      for (const q of this.splats) q.life -= dt;
      this.splats = this.splats.filter(q => q.life > 0);

      if (this.growing) {
        const w = this.growing, g = this.left.getContext('2d'); w.t += dt;
        while (w.off.length && w.off[0].at <= w.t) {
          const { c } = w.off.shift(); c.on = true; this.eaten--;
          this.rect(g, c, (x, y, a, b) => g.drawImage(this.full, x, y, a, b, x, y, a, b));
        }
        if (!w.off.length) { this.growing = null; this.since = 0; w.r(); }
      } else if (!this.over && this.goal === 1 && this.cells.length && this.eaten >= this.cells.length) {
        this.over = true; this.el.dataset.eaten = ''; this.left.getContext('2d').clearRect(0, 0, this.left.width, this.left.height);
        this.finish();
      }
      if (!this.bugs.length && !this.bits.length && !this.splats.length && !this.growing && !this.hungry() && !this.late) {
        busy.delete(this);
        if (this.eaten >= this.cells.length) this.view.remove(); else if (!this.eaten) this.show();
      }
    }
    paint() {
      const g = this.view.getContext('2d'), { d, cell } = this;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.view.width, this.view.height); g.drawImage(this.left, 0, 0);
      g.setTransform(d, 0, 0, d, 0, 0); g.imageSmoothingEnabled = false;
      for (const s of this.splats) { g.globalAlpha = min(1, s.life * 1.6); g.fillStyle = s.color; for (const [x, y] of s.px) g.fillRect(s.x + x * s.k, s.y + y * s.k, s.k * 1.6, s.k * 1.6); }
      g.globalAlpha = 1;
      for (const q of this.bits) { g.fillStyle = q.color; const s = cell * min(1, q.life * 3); g.fillRect(q.x - s / 2, q.y - s / 2, s, s); }
      for (const b of this.bugs) b.draw(g);
    }
  }

  let raf = 0, last = 0;
  function run() { if (!raf) { last = 0; raf = requestAnimationFrame(tick); } }
  function tick(now) {
    raf = 0;
    const dt = last ? min(0.05, (now - last) / 1000) : 1 / 60; last = now;
    for (const m of [...busy]) {
      if (!m.el.isConnected) { m.stop(); m.finish(); continue; }
      m.step(dt / 2); m.step(dt / 2); m.paint();
    }
    if (busy.size && !raf) raf = requestAnimationFrame(tick);
  }
  addEventListener('pointerdown', e => { for (const m of [...busy]) if (m.o.squash) m.hit(e.clientX, e.clientY); });

  const clear = el => { const m = tables.get(el); if (m) { m.dead = true; m.stop(); m.show(); m.ro.disconnect(); m.finish(); tables.delete(el); } };
  const meal = (el, o = {}) => {
    let m = tables.get(el);
    if (m && o.bug && o.bug !== m.kind) { clear(el); m = null; }
    if (!m) tables.set(el, m = new Meal(el, o));
    return m;
  };

  window.crawler = {
    bugs: ['caterpillar', 'ants', 'ladybug', 'beetle', 'moth', 'hopper'],
    meal, clear,
    eat: (el, o) => meal(el, o).to(1),
    restore: (el, seconds) => tables.get(el)?.restore(seconds) ?? Promise.resolve(),
    /** A still picture of a bug, as a canvas. */
    portrait(kind, k = 2) {
      const n = 52, c = canvasOf(n * k, n * k), g = c.getContext('2d'); g.imageSmoothingEnabled = false;
      if (kind === 'caterpillar') {
        const b = Object.assign(Object.create(Bug.prototype), { k, x: n * k * 0.72, y: n * k * 0.58, a: 0, walked: k * 12, m: { eaten: 0, cells: [1], time: 0, hungry: () => false } });
        b.path = Array.from({ length: 33 }, (_, i) => ({ x: b.x - i * k, y: b.y }));
        b.draw(g);
      } else {
        const b = sprite(kind, 0, BUGS[kind].flap ? -Math.PI / 2 : -0.6), at = (n - S) / 2 * k;
        g.globalAlpha = 0.2; g.drawImage(b.dark, at + 2 * k, at + 3 * k, S * k, S * k); g.globalAlpha = 1;
        g.drawImage(b, at, at, S * k, S * k);
      }
      return c;
    },
  };
})();
