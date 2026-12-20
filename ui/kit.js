// Small helpers for the examples. `auto` plays an example once when the gallery opens it with #auto.
const $ = s => document.querySelector(s);
const pause = ms => new Promise(r => setTimeout(r, ms));
// <body data-scene="night"> puts a landscape behind the page.
if (document.body.dataset.scene) {
  const land = Object.assign(document.createElement('canvas'), { className: 'land', ariaHidden: 'true' });
  land.dataset.scene = document.body.dataset.scene;
  document.body.prepend(land); scenery.start(land);
}
function auto(play) {
  if (location.hash !== '#auto' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let used = false;
  addEventListener('pointerdown', () => { used = true; }, { once: true });
  addEventListener('keydown', () => { used = true; }, { once: true });
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect(); await pause(900); if (!used) play();
  }, { threshold: 0.6 });
  io.observe(document.querySelector('main'));
}
