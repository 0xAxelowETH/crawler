// The big word gets eaten, grows back, and the next guest arrives with its own weather.
const word = document.getElementById('word'), row = document.querySelector('.bugs'), sky = document.querySelector('.sky');
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WEATHER = { caterpillar: 'spring', ants: 'sunset', ladybug: 'noon', beetle: 'dusk', moth: 'night', hopper: 'meadow' };
let turn = 0;

function weather(bug) {
  const name = WEATHER[bug];
  document.querySelectorAll('.sky canvas[data-scene]').forEach(c => c.scene.set(name));
  sky.style.setProperty('--word', scenery.scenes[name].ink);
}

// Stones and roots in the soil: one tile, repeated.
(() => {
  const c = Object.assign(document.createElement('canvas'), { width: 128, height: 128 }), g = c.getContext('2d');
  let s = 11; const r = () => (s = s * 16807 % 2147483647) / 2147483647;
  const put = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  for (let i = 0; i < 90; i++) put(r() * 126 | 0, r() * 126 | 0, 1 + r() * 2 | 0, 1, r() > 0.5 ? 'rgb(0 0 0 / .16)' : 'rgb(255 190 140 / .12)');
  const save = n => document.documentElement.style.setProperty(n, `url(${c.toDataURL()})`);
  save('--grit');                            // no stones behind text
  for (let i = 0; i < 7; i++) {
    const x = 4 + r() * 112 | 0, y = 4 + r() * 114 | 0, w = 4 + r() * 5 | 0;
    put(x + 1, y, w - 2, 4, '#8d6a5e'); put(x, y + 1, w, 2, '#8d6a5e'); put(x + 1, y, w - 3, 1, '#b8937f'); put(x + 1, y + 3, w - 2, 1, '#5f4039');
  }
  save('--stones');
})();

const buttons = crawler.bugs.map(bug => {
  const b = document.createElement('button');
  b.type = 'button'; b.setAttribute('aria-pressed', 'false');
  b.append(crawler.portrait(bug, 2), bug[0].toUpperCase() + bug.slice(1));
  b.onclick = () => feed(bug);
  row.append(b);
  return b;
});

async function feed(bug) {
  const me = ++turn;
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', crawler.bugs[i] === bug));
  await crawler.restore(word, 0.4);
  if (me !== turn) return;
  crawler.clear(word); weather(bug);        // the new ink has to be there before the letters are copied
  if (!calm) await wait(650);
  if (me !== turn) return;
  await crawler.eat(word, { bug, squash: true });
  await wait(1900);
  if (me !== turn) return;
  await crawler.restore(word);
  await wait(1200);
  if (me === turn && !calm) feed(crawler.bugs[(crawler.bugs.indexOf(bug) + 1) % crawler.bugs.length]);
}
weather('caterpillar');
if (!calm) setTimeout(() => { if (!turn) feed('caterpillar'); }, 900);
