/*!
 * In the Stands — overview page side of the landing → overview photo transition.
 *
 * The league landing page (league-landing.js) names the photos on screen its-photo-0..n right before
 * it navigates here, and leaves their asset ids in sessionStorage. This script gives the matching
 * carousel slides the same names when the page is revealed, so the browser flies each photo into place.
 *
 * It is loaded only when a hand-off is waiting, by this inline snippet in the site-wide head code
 * (it also holds the first frame until the page has finished parsing, so the carousel exists when the photos land):
 *   <script>(function(){try{if(!/^\/overview\//.test(location.pathname)||!sessionStorage.getItem('its-vt'))return;
 *   document.write('<link rel="expect" href="#its-vt-end" blocking="render"><script src=".../overview-transition.js"><\/script>')}catch(e){}})()</script>
 * (#its-vt-end never exists, so rendering waits for the end of the document.)
 */
(function () {
  'use strict';
  const KEY = 'its-vt';
  const DUR = 650, EASE = 'cubic-bezier(.2,.75,.15,1)';
  const names = [0, 1, 2, 3, 4, 5].map(i => 'its-photo-' + i);

  const css = document.createElement('style');
  css.textContent = `
@view-transition { navigation: auto; }
@media (prefers-reduced-motion: reduce) { @view-transition { navigation: none; } }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: .4s; }
${names.map(n => `::view-transition-group(${n})`).join(',')} {
  animation-duration: ${DUR}ms; animation-timing-function: ${EASE}; border-radius: 8px; overflow: clip; z-index: 10; }
${names.map(n => `::view-transition-old(${n}),::view-transition-new(${n})`).join(',')} {
  height: 100%; width: 100%; object-fit: cover; mix-blend-mode: normal; }
/* The landing photo stays put underneath while the carousel image fades in over it, so a slide
   that is still loading never flashes empty. */
${names.map(n => `::view-transition-old(${n})`).join(',')} { animation: its-vt-out .2s linear ${DUR - 150}ms both; }
${names.map(n => `::view-transition-new(${n})`).join(',')} { animation: its-vt-in ${DUR * 0.6}ms ease-out both; }
@keyframes its-vt-out { to { opacity: 0; } }
@keyframes its-vt-in { from { opacity: 0; } }`;
  document.head.appendChild(css);

  let hand = null;
  try {
    hand = JSON.parse(sessionStorage.getItem(KEY) || 'null');
    sessionStorage.removeItem(KEY);
  } catch (e) {}
  const here = location.pathname.replace(/\/$/, '');
  if (!hand || !hand.ids || Date.now() - hand.t > 15000 || hand.path.replace(/\/$/, '') !== here) hand = null;

  const assetId = src => (src.split('?')[0].split('/').pop() || '').split('_')[0];

  addEventListener('pagereveal', e => {
    const carousel = document.querySelector('.swiper.feature');
    if (!e.viewTransition || !hand || !carousel) return;
    // Unloaded slides are 0px wide until their image arrives. Give the incoming photos their real shape now
    // (the landing page knew it) so the carousel is laid out correctly in the frame they land in.
    if (hand.r) {
      const ratio = {};
      hand.ids.forEach((id, i) => { if (hand.r[i]) ratio[id] = hand.r[i]; });
      let changed = false;
      carousel.querySelectorAll('img').forEach(img => {
        const r = ratio[assetId(img.getAttribute('src') || '')];
        if (r && !img.complete) { img.style.aspectRatio = String(r); changed = true; }
      });
      const sw = carousel.swiper;
      if (changed && sw && sw.params && sw.params.loop) { sw.update(); sw.slideTo(sw.getSlideIndexByData(0), 0, false); }
    }
    const cx = innerWidth / 2, used = new Set(), named = [];
    const imgs = [...carousel.querySelectorAll('img')].map(img => ({ img, id: assetId(img.getAttribute('src') || ''), b: img.getBoundingClientRect() }))
      .filter(o => o.b.width > 0 && o.b.right > 0 && o.b.left < innerWidth && o.b.bottom > 0 && o.b.top < innerHeight);
    hand.ids.forEach((id, i) => {
      const best = imgs.filter(o => o.id === id && !used.has(o.img))
        .sort((a, b) => Math.abs(a.b.left + a.b.width / 2 - cx) - Math.abs(b.b.left + b.b.width / 2 - cx))[0];
      if (!best) return;
      used.add(best.img);
      best.img.style.viewTransitionName = 'its-photo-' + i;
      named.push(best.img);
    });
    document.documentElement.dataset.itsVt = named.length; // how many photos flew in (handy when debugging)
    hand = null;
    const clear = () => named.forEach(img => { img.style.viewTransitionName = ''; });
    e.viewTransition.finished.then(clear, clear);
  });
})();
