/* In the Stands — stadium guide (/overview/*) scripts that run as the page is read. Served from jsDelivr pinned to a
   commit; see README. Loaded by a plain (not defer) <script src> in the "ov26 page code" embed, before Webflow's own
   script. Each part is wrapped in try/catch so one failing part doesn't stop the rest (as separate tags did).
   guide-end.js has the parts that run at the very end of the page. */

/* ========== was: template head code (these wait for DOMContentLoaded) ========== */

try {
/* Around the park: a place's details open in a panel over the map (desktop) or full screen (below 992px)
   instead of going to its bar / hotel page. The section itself is built by the footer script; this runs after it.
   Address, kind of bar, photo credit and "suggested by" come from the place's own page, fetched when it opens.
   That page is still linked at the bottom of the panel, and cmd/ctrl-click still opens it in a new tab.
   Places of interest have no page: their address, category and photo credit ride along on the card (data-addr etc.). */
document.addEventListener('DOMContentLoaded', function () {
  var sec = document.getElementById('nearby');
  if (!sec) return;
  var mapwrap = sec.querySelector('.nb26_mapwrap'), list = sec.querySelector('.nb26_list');
  var mq = window.matchMedia('(max-width:991px)');
  var cache = {}, current = null, opener = null, pushed = false;

  // filter chips use the same words as the site (the footer script already does; kept as a safety net)
  var CHIP = { eat: 'Bars & Restaurants', hotel: 'Lodging', see: 'Places of interest' };
  sec.querySelectorAll('.nb26_chip[data-f]').forEach(function (b) {
    var label = CHIP[b.dataset.f], t = b.lastChild;
    if (label && t && t.nodeType === 3) t.textContent = t.textContent.replace(/^\D+/, label + ' ');
  });

  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function txt(root, sel) { var e = root.querySelector(sel); return e ? e.textContent.trim() : ''; }
  var SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="';
  var PIN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>';

  // everything shown up front comes from the card itself
  function data(card) {
    var name = card.querySelector('.nb26_name'), thumb = card.querySelector('.nb26_thumb'), type = card.querySelector('.nb26_type svg');
    // matching quotes, so file names with brackets in them, like "photo (1).jpg", stay whole
    var img = thumb && !thumb.classList.contains('is-empty') && (thumb.style.backgroundImage.match(/url\((['"]?)(.*?)\1\)/) || [])[2];
    return {
      card: card, type: card.dataset.type, name: name.textContent.trim(), detail: name.getAttribute('href'), img: img || '',
      icon: type ? type.outerHTML : '', dist: txt(card, '.nb26_dist'), desc: txt(card, '.nb26_desc'),
      addr: card.dataset.addr || '', cat: card.dataset.cat || '', credit: card.dataset.credit || '',
      links: [].map.call(card.querySelectorAll('.nb26_links a'), function (a) { return { label: a.textContent.replace('↗', '').trim(), href: a.getAttribute('href') }; })
    };
  }
  function extra(p) {
    if (!p.detail || p.detail.charAt(0) === '#') return Promise.resolve(null);
    return cache[p.detail] || (cache[p.detail] = fetch(p.detail, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (h) {
      if (!h) return null;
      var d = new DOMParser().parseFromString(h, 'text/html');
      function t(sel) { var e = d.querySelector(sel); return e && !e.closest('.w-condition-invisible') && !e.classList.contains('w-dyn-bind-empty') ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
      return { address: t('.address'), kind: t('.type_of_food'), credit: t('.image_source'), by: t('.suggested_by_wrapper') };
    }).catch(function () { delete cache[p.detail]; return null; }));
  }

  var sheet = document.createElement('div');
  sheet.className = 'nb26_sheet';
  sheet.setAttribute('role', 'dialog');
  sheet.setAttribute('aria-labelledby', 'nb26-sheet-title');
  sheet.tabIndex = -1;
  sheet.innerHTML = '<div class="nb26_sheet_bar"><button type="button" class="nb26_sheet_btn" data-close aria-label="Close">' + SVG + 'M6 6l12 12M18 6L6 18"/></svg></button>' +
    '<span class="nb26_sheet_nav"><button type="button" class="nb26_sheet_btn" data-step="-1" aria-label="Previous place">' + SVG + 'M15 5l-7 7 7 7"/></svg></button>' +
    '<button type="button" class="nb26_sheet_btn" data-step="1" aria-label="Next place">' + SVG + 'M9 5l7 7-7 7"/></svg></button></span></div><div class="nb26_sheet_inner"></div>';
  var inner = sheet.querySelector('.nb26_sheet_inner');

  // over the map on desktop; on smaller screens it lives in <body> so it can cover the whole screen
  function place() {
    var host = mq.matches ? document.body : mapwrap;
    if (sheet.parentNode !== host) host.appendChild(sheet);
    sheet.setAttribute('aria-modal', String(mq.matches));
    document.documentElement.classList.toggle('nb26-lock', !!(current && mq.matches));
  }
  place();
  if (mq.addEventListener) mq.addEventListener('change', place); else mq.addListener(place);

  function showAddr(p, address) {
    var a = inner.querySelector('.nb26_sheet_addr');
    a.innerHTML = PIN + '<span>' + esc(address) + '</span><a href="https://www.google.com/maps/dir/?api=1&amp;destination=' + encodeURIComponent(p.name + ', ' + address) + '" target="_blank" rel="noopener">Directions ↗</a>';
    a.hidden = false;
  }
  function fill(p) {
    var kind = p.type === 'eat' ? 'Bar &amp; restaurant' : p.type === 'hotel' ? 'Hotel' : esc(p.cat || 'Place of interest');
    inner.innerHTML =
      (p.img ? '<div class="nb26_sheet_img" style="background-image:url(\'' + esc(p.img) + '\')"><span class="nb26_sheet_credit"></span></div>'
        : '<div class="nb26_sheet_img is-empty" data-type="' + p.type + '">' + p.icon + '<span class="nb26_sheet_credit"></span></div>') +
      '<div class="nb26_sheet_body" data-type="' + p.type + '">' +
      '<div class="nb26_type">' + p.icon + '<span class="nb26_sheet_kind">' + kind + '</span></div>' +
      '<h3 class="nb26_sheet_title" id="nb26-sheet-title">' + esc(p.name) + '</h3>' +
      (p.dist ? '<div class="nb26_dist">' + esc(p.dist) + '</div>' : '') +
      '<div class="nb26_sheet_addr" hidden></div>' +
      (p.desc ? '<p class="nb26_sheet_desc">' + esc(p.desc) + '</p>' : '') +
      (p.links.length ? '<div class="nb26_sheet_ctas">' + p.links.map(function (l, i) {
        return '<a class="nb26_sheet_cta' + (i ? '' : ' is-primary') + '" href="' + esc(l.href) + '" target="_blank" rel="noopener' + (p.type === 'see' ? '' : ' sponsored') + '">' + esc(l.label) + ' ↗</a>';
      }).join('') + '</div>' : '') +
      '<div class="nb26_sheet_foot"><span class="nb26_sheet_by"></span>' +
      (p.detail && p.detail.charAt(0) !== '#' ? '<a class="nb26_sheet_full" href="' + esc(p.detail) + '">Open full page</a>' : '') + '</div></div>';
    sheet.scrollTop = 0;
    if (p.addr) showAddr(p, p.addr);
    if (p.credit) inner.querySelector('.nb26_sheet_credit').textContent = 'Photo: ' + p.credit;
    extra(p).then(function (x) {
      if (!x || current !== p) return;
      if (x.address) showAddr(p, x.address);
      if (x.kind && p.type === 'eat') inner.querySelector('.nb26_sheet_kind').textContent = x.kind;
      if (x.credit) inner.querySelector('.nb26_sheet_credit').textContent = 'Photo: ' + x.credit;
      if (x.by && x.by !== 'Suggested by') inner.querySelector('.nb26_sheet_by').textContent = x.by;
    });
  }

  function open(card) {
    var p = data(card), was = current;
    current = p;
    opener = card.querySelector('.nb26_name');
    // highlight its card and pin (the footer script's own hover handler does this)
    card.dispatchEvent(new MouseEvent('mouseenter'));
    fill(p);
    place();
    sec.classList.add('nb26--detail');
    if (!was) {
      void sheet.offsetWidth; // so the slide-in transition runs
      sheet.classList.add('is-open');
      // full screen: the phone's back button closes it
      if (mq.matches) { try { history.pushState({ nb26: 1 }, ''); pushed = true; } catch (e) {} }
    }
    sheet.querySelector('[data-close]').focus({ preventScroll: true });
  }
  function close(fromBack) {
    if (!current) return;
    current = null;
    sheet.classList.remove('is-open');
    sec.classList.remove('nb26--detail');
    place();
    if (pushed && !fromBack) history.back();
    pushed = false;
    if (opener && document.contains(opener)) opener.focus({ preventScroll: true });
  }
  function step(d) {
    var cards = [].filter.call(list.querySelectorAll('.nb26_card'), function (c) { return c.style.display !== 'none'; });
    if (!cards.length || !current) return;
    var i = cards.indexOf(current.card), next = cards[(i + d + cards.length) % cards.length];
    open(next);
    if (!mq.matches) next.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  list.addEventListener('click', function (e) {
    var a = e.target.closest('.nb26_name, .nb26_thumb');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    e.preventDefault();
    open(a.closest('.nb26_card'));
  });
  sheet.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.hasAttribute('data-close')) close(); else if (b.dataset.step) step(+b.dataset.step);
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && current) close(); });
  window.addEventListener('popstate', function () { if (current && pushed) { pushed = false; close(true); } });
});
} catch (e) { console.error(e); }

try {
/* Shared anchor scrolling for the sticky subnav and Essentials cards. */
(function () {
  var cancelPrevious = null;
  var cancelEvents = ['wheel', 'touchstart', 'keydown'];

  window.itsGuideScrollTo = function (target, hash) {
    if (cancelPrevious) cancelPrevious();
    var bar = document.querySelector('.subnav26');
    var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var behavior = reducedMotion ? 'instant' : 'smooth';
    function gap() {
      return target.getBoundingClientRect().top - (bar ? bar.getBoundingClientRect().height : 0) - 16;
    }
    function scroll() {
      window.scrollTo({ top: Math.max(0, window.pageYOffset + gap()), behavior: behavior });
    }
    scroll();
    if (history.replaceState) history.replaceState(history.state, '', hash);

    // Images may finish loading mid-scroll. Correct the offset once the scroll settles.
    // A new anchor click or user input cancels this correction and removes all listeners.
    var last = -1, n = 0, timer;
    function cancel() {
      clearTimeout(timer);
      cancelEvents.forEach(function (type) { window.removeEventListener(type, cancel); });
      if (cancelPrevious === cancel) cancelPrevious = null;
    }
    cancelPrevious = cancel;
    cancelEvents.forEach(function (type) { window.addEventListener(type, cancel, { passive: true }); });
    function settle() {
      timer = setTimeout(function () {
        if (++n > 20 || !document.contains(target)) return cancel();
        if (window.pageYOffset !== last) { last = window.pageYOffset; return settle(); }
        cancel();
        if (Math.abs(gap()) > 3) scroll();
      }, 200);
    }
    settle();
  };
})();

document.addEventListener('DOMContentLoaded', function () {
  var bar = document.querySelector('.subnav26');
  if (!bar) return;
  bar.addEventListener('click', function (e) {
    var a = e.target.closest('a[href^="#"]');
    var id = a && a.getAttribute('href').slice(1);
    var target = id && document.getElementById(id);
    if (!target) return;
    e.preventDefault();
    e.stopPropagation();
    window.itsGuideScrollTo(target, '#' + id);
  });
});
} catch (e) { console.error(e); }

try {
/* Around the park: measure the subnav and chips so the sticky chips and map line up under it (see the CSS above),
   and after a chip is picked deep in the list, bring the top of the now shorter list back into view. */
document.addEventListener('DOMContentLoaded', function () {
  var nb = document.querySelector('.nb26'), ch = nb && nb.querySelector('.nb26_chips'), sub = document.querySelector('.subnav26');
  if (!ch) return;
  function set() {
    nb.style.setProperty('--nb26-sub', (sub ? Math.round(sub.getBoundingClientRect().height) : 0) + 'px');
    nb.style.setProperty('--nb26-chips', Math.round(ch.getBoundingClientRect().height) + 'px');
  }
  set();
  if (window.ResizeObserver) { var ro = new ResizeObserver(set); ro.observe(ch); if (sub) ro.observe(sub); }
  window.addEventListener('resize', set);
  ch.addEventListener('click', function (e) {
    var g = nb.querySelector('.nb26_grid');
    if (!g || !e.target.closest('.nb26_chip')) return;
    setTimeout(function () {
      var top = ch.getBoundingClientRect().bottom + 8, gt = g.getBoundingClientRect().top;
      if (gt < top - 4) window.scrollBy({ top: gt - top, behavior: 'smooth' });
    }, 0);
  });
});
} catch (e) { console.error(e); }

try {
document.addEventListener('DOMContentLoaded', function () {
  var sub = document.querySelector('.subnav26'), links = sub && sub.querySelector('.subnav26_links');
  if (!links) return;
  var src = links.querySelectorAll('a');
  var w = document.createElement('div');
  w.className = 'subnav26_jump';
  w.innerHTML = '<button type="button" class="subnav26_jump_btn" aria-expanded="false" aria-controls="subnav26-jump-menu"><span class="k">Jump to</span><span class="c">Sections</span>' +
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg></button>' +
    '<nav class="subnav26_jump_menu" id="subnav26-jump-menu" aria-label="Sections" hidden></nav>';
  var btn = w.querySelector('button'), menu = w.querySelector('nav'), cur = w.querySelector('.c');
  [].forEach.call(src, function (a) { var c = a.cloneNode(true); c.classList.remove('w--current'); menu.appendChild(c); });
  links.parentNode.insertBefore(w, links.nextSibling);
  function sync() {
    var on = links.querySelector('a.w--current');
    cur.textContent = on ? on.textContent : 'Sections';
    [].forEach.call(menu.children, function (m, i) { m.classList.toggle('is-current', src[i] === on); });
  }
  sync();
  new MutationObserver(sync).observe(links, { subtree: true, attributes: true, attributeFilter: ['class'] });
  function show(o) { btn.setAttribute('aria-expanded', String(o)); menu.hidden = !o; }
  btn.addEventListener('click', function () { show(menu.hidden); });
  menu.addEventListener('click', function () { show(false); });
  document.addEventListener('click', function (e) { if (!w.contains(e.target)) show(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { show(false); btn.focus(); } });
});
} catch (e) { console.error(e); }

try {
document.addEventListener('DOMContentLoaded', function () {
  var h = document.querySelector('.hero26.bleed26'), c = h && h.querySelector('.hero26_content');
  if (!c) return;
  function set() {
    // where the photo card starts: just below the opened/capacity row plus --hero26-gap (long stadium names wrap)
    var gap = parseFloat(getComputedStyle(h).getPropertyValue('--hero26-gap')) || 96;
    h.style.setProperty('--hero26-top', Math.round(c.getBoundingClientRect().bottom - h.getBoundingClientRect().top + gap) + 'px');
  }
  set();
  window.addEventListener('resize', set);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(set);
});
} catch (e) { console.error(e); }

/* ========== was: "ov26 page code" embed ========== */

try {
/* More (2026-12-10): wraps everything from Team Gear to the Blog in <div id="more"> and adds "More" to the end of the
   subnav. Runs as the page is read, before Webflow's script (which marks the current subnav link) and before the head
   script copies the links into the phone dropdown. Styles: "More". */
(function () {
  var first = document.getElementById('the_gear');
  var links = document.querySelector('.subnav26 .subnav26_links');
  if (!first || document.getElementById('more')) return;
  // 2026-12-14: most guides have no Stories (and some no Other Ballparks), so the group ends at the last of Team Gear's
  // siblings that isn't a code embed; before, guides without Stories got no group, no "More" link and no white band
  var last = first;
  for (var s = first.nextElementSibling; s; s = s.nextElementSibling) if (!s.classList.contains('w-embed') && s.tagName !== 'SCRIPT') last = s;
  var box = document.createElement('div'); box.id = 'more'; box.className = 'more26';
  first.parentNode.insertBefore(box, first);
  var el = first;
  while (el) { var next = el.nextElementSibling; box.appendChild(el); if (el === last) break; el = next; }
  if (links) {
    var a = document.createElement('a'); a.href = '#more'; a.className = 'subnav26_link'; a.textContent = 'More';
    links.appendChild(a);
  }
})();
} catch (e) { console.error(e); }

try {
/* Scroll photo (2026-12, Figma 76:3). A fixed copy of the hero photo sits inside the hero (above the hero's sand, below
   its marquee, slides and arrows). It's clipped to the hero card, then as the card nears the top it grows to the whole
   window; the intro and Essentials scroll over it. As Getting There comes in, the photo fades to sand and that section
   fades in. Styles: the "Scroll photo" block above. */
(function () {
  var hero = document.querySelector('.hero26.bleed26'), card = hero && hero.querySelector('.hero26_card');
  var src = card && card.querySelector('.hero26_bg'), zone = document.querySelector('.bg26_zone');
  var gt = document.getElementById('GETTING_THERE');
  var nav = document.querySelector('.subnav26_scope .subnav26');
  if (!src || !zone || !(window.CSS && CSS.supports && CSS.supports('clip-path', 'inset(0 0 0 0 round 4px)'))) return;
  var L = document.createElement('div');
  L.className = 'bg26';
  L.setAttribute('aria-hidden', 'true');
  var img = document.createElement('img');
  img.alt = '';
  img.decoding = 'async';
  if (src.getAttribute('srcset')) { img.srcset = src.getAttribute('srcset'); img.sizes = '100vw'; }
  img.src = src.currentSrc || src.src;
  var dim = document.createElement('div'); dim.className = 'bg26_dim';
  var sand = document.createElement('div'); sand.className = 'bg26_sand';
  L.appendChild(img); L.appendChild(dim); L.appendChild(sand);
  hero.insertBefore(L, hero.firstChild);
  document.documentElement.classList.add('bg26-on');

  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x * x * (3 - 2 * x); }
  var queued = false, lastQ = -1;
  function draw() {
    queued = false;
    var vh = window.innerHeight, vw = document.documentElement.clientWidth, r = card.getBoundingClientRect();
    // grow: starts once the card's top reaches ~120px (just under the subnav), done 60% of a window-height later
    var start = Math.min(120, vh * 0.15);
    var p = ease(clamp((start - r.top) / (vh * 0.6))), k = 1 - p;
    var rad = (parseFloat(getComputedStyle(card).borderTopLeftRadius) || 0) * k;
    var top = Math.min(vh, Math.max(0, r.top)) * k;
    if (nav) { nav.style.setProperty('--sn-k', k.toFixed(3)); nav.style.setProperty('--sn-x', (Math.max(0, r.left) * k).toFixed(1) + 'px'); }
    L.style.clipPath = 'inset(' + top.toFixed(1) + 'px ' + (Math.max(0, vw - r.right) * k).toFixed(1) + 'px 0px ' +
      (Math.max(0, r.left) * k).toFixed(1) + 'px round ' + rad.toFixed(1) + 'px ' + rad.toFixed(1) + 'px 0px 0px)';
    // fade to sand: while Getting There's top moves from 90% to 70% of the window height (2026-12-10: was 85% to 35%)
    var q = gt ? ease(clamp((vh * 0.9 - gt.getBoundingClientRect().top) / (vh * 0.2))) : 0;
    if (Math.abs(q - lastQ) > 0.001) {
      lastQ = q;
      sand.style.opacity = q.toFixed(3);
      if (gt) gt.style.setProperty('--bg26-q', q.toFixed(3));
      document.documentElement.classList.toggle('ess26-light', q > .5);
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  draw();
})();
} catch (e) { console.error(e); }

try {
/* Special features carousel (2026-12, Figma 622:1592), built from the hidden features list (Div Block 124) under
   "At the ballpark"; the old Webflow slider is hidden once this is built. Heading: "What makes {stadium} unique".
   Loops both ways. Styles: the "Special features carousel" block above. */
(function () {
  var sec = document.getElementById('ballpark_features');
  var items = sec ? [].slice.call(sec.querySelectorAll('.div-block-124 .features_wrapper')) : [];
  items = items.filter(function (w) { return w.querySelector('img') && !w.classList.contains('w-condition-invisible'); });
  if (!items.length) return;
  var h = sec.querySelector('h3'), name = document.querySelector('.hero26_title');
  if (h && name) h.textContent = 'What makes ' + name.textContent.trim() + ' unique';

  var root = document.createElement('div'); root.className = 'sf26';
  root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'carousel');
  root.setAttribute('aria-label', h && h.textContent.trim() ? h.textContent.trim() : 'Special features');
  var stage = document.createElement('div'); stage.className = 'sf26_stage'; root.appendChild(stage);
  var data = items.map(function (w, i) {
    var s = document.createElement('div'); s.className = 'sf26_slide';
    s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide');
    s.setAttribute('aria-label', (i + 1) + ' of ' + items.length);
    s.appendChild(w.querySelector('.features_images a') || w.querySelector('img'));
    stage.appendChild(s);
    var title = w.querySelector('.at_the_ballpark'), body = w.querySelector('.w-richtext') || w.querySelector('.features_description > :not(.at_the_ballpark)');
    return { el: s, title: title ? title.textContent.trim() : '', body: body, d: 0 };
  });
  var text = document.createElement('div'); text.className = 'sf26_text'; text.setAttribute('aria-live', 'polite');
  var ht = document.createElement('h4'); ht.className = 'sf26_title';
  var desc = document.createElement('div'); desc.className = 'sf26_desc';
  text.appendChild(ht); text.appendChild(desc); root.appendChild(text);
  var nav = document.createElement('div'); nav.className = 'sf26_nav';
  function btn(label, d) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'sf26_btn'; b.setAttribute('aria-label', label);
    b.innerHTML = '<svg width="8" height="14" viewBox="0 0 8 14" fill="none" aria-hidden="true"><path d="' + d + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    nav.appendChild(b); return b;
  }
  var prev = btn('Previous feature', 'M7 1L1 7L7 13'), next = btn('Next feature', 'M1 1L7 7L1 13');
  if (data.length > 1) root.appendChild(nav);
  if (h && h.parentNode === sec) sec.insertBefore(root, h.nextSibling); else sec.insertBefore(root, sec.firstChild);
  sec.classList.add('sf26-on');

  var n = data.length, cur = 0, L = {};
  function measure() {
    root.style.marginLeft = ''; root.style.width = '';
    var r = sec.getBoundingClientRect(), cs = getComputedStyle(sec);
    var colL = r.left + parseFloat(cs.paddingLeft), colW = r.width - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var vw = document.documentElement.clientWidth, desk = window.innerWidth >= 992;
    root.style.marginLeft = (-colL) + 'px'; root.style.width = vw + 'px';
    if (desk) {
      // Figma at 1440: column 1376 wide from x 32; text at +117, photo at +350, 792 x 504; sides 640 x 408
      var W = Math.min(792, colW - 350 - 60), k = W / 792;
      L = { x: colL + 350, W: W, H: W * 504 / 792, s: 640 / 792, gapR: 141 * k, gapL: 350 - 117 + 24, top: 44 };
      text.style.left = (colL + 117) + 'px'; sec.style.setProperty('--sf-tx', '117px');
    } else {
      var W2 = colW * (window.innerWidth < 768 ? .86 : .78);
      L = { x: colL, W: W2, H: W2 * 504 / 792, s: .81, gapR: 16, gapL: 16, top: 0 };
      text.style.left = ''; text.style.paddingLeft = colL + 'px'; text.style.paddingRight = (vw - colL - colW) + 'px';
    }
    if (desk) { text.style.paddingLeft = ''; text.style.paddingRight = ''; }
    stage.style.height = (L.top + L.H) + 'px';
    data.forEach(function (o) { o.el.style.top = L.top + 'px'; o.el.style.width = L.W + 'px'; o.el.style.height = L.H + 'px'; });
  }
  function offset(i) { // signed distance from the active slide, wrapping around
    var d = ((i - cur) % n + n) % n;
    return d > n / 2 ? d - n : d;
  }
  function place(anim) {
    var w = L.W * L.s, h = L.H * L.s;
    data.forEach(function (o, i) {
      var d = offset(i), x, s = d === 0 ? 1 : L.s;
      if (d === 0) x = L.x;
      else if (d > 0) x = L.x + L.W + L.gapR + (d - 1) * (w + L.gapR);
      else x = L.x - L.gapL - w + (d + 1) * (w + L.gapR);
      // a photo that wraps from one side to the other jumps instead of sliding across
      o.el.classList.toggle('no-anim', !anim || Math.abs(d - o.d) > 1);
      o.d = d; o.x = x; o.y = d === 0 ? 0 : (L.H - h) / 2; o.s = s;
      o.el.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(o.y) + 'px) scale(' + s + ')';
      o.el.classList.toggle('is-active', d === 0);
      o.el.setAttribute('aria-hidden', d === 0 ? 'false' : 'true');
      [].forEach.call(o.el.querySelectorAll('a,button'), function (el) { el.tabIndex = d === 0 ? 0 : -1; });
    });
  }
  function setText(o) {
    ht.textContent = o.title;
    desc.innerHTML = ''; if (o.body) desc.appendChild(o.body.cloneNode(true));
  }
  var tid;
  function show(i, anim) {
    cur = ((i % n) + n) % n;
    place(anim);
    var o = data[cur];
    if (!anim) { setText(o); return; }
    text.classList.add('is-out'); clearTimeout(tid);
    tid = setTimeout(function () { setText(o); text.classList.remove('is-out'); }, 200);
  }
  prev.addEventListener('click', function () { show(cur - 1, true); });
  next.addEventListener('click', function () { show(cur + 1, true); });
  // a faded neighbour moves to the middle instead of opening its lightbox
  data.forEach(function (o, j) {
    o.el.addEventListener('click', function (e) { if (j !== cur) { e.preventDefault(); e.stopImmediatePropagation(); show(j, true); } }, true);
  });
  root.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(cur - 1, true); else if (e.key === 'ArrowRight') show(cur + 1, true);
  });
  // swipe: drag the photos with a finger or the mouse (they follow along), or a two-finger trackpad swipe
  var drag = null, dragged = false;
  stage.addEventListener('pointerdown', function (e) {
    if (n < 2 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, dx: 0 }; dragged = false;
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(dy)) { if (Math.abs(dy) > 12) drag = null; return; }
      drag.on = true; dragged = true; stage.classList.add('is-drag');
      try { stage.setPointerCapture(e.pointerId); } catch (err) {}
    }
    drag.dx = dx;
    data.forEach(function (o) {
      o.el.classList.add('no-anim');
      o.el.style.transform = 'translate(' + Math.round(o.x + dx) + 'px,' + Math.round(o.y) + 'px) scale(' + o.s + ')';
    });
  });
  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    var d = drag; drag = null; stage.classList.remove('is-drag');
    if (!d.on) return;
    if (Math.abs(d.dx) > Math.min(60, L.W * .15)) show(cur + (d.dx < 0 ? 1 : -1), true);
    else place(true);
  }
  stage.addEventListener('pointerup', endDrag);
  stage.addEventListener('pointercancel', endDrag);
  stage.addEventListener('lostpointercapture', endDrag);
  // a drag isn't a click: don't open the photo or jump to the tapped slide
  stage.addEventListener('click', function (e) { if (dragged) { e.preventDefault(); e.stopImmediatePropagation(); dragged = false; } }, true);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  var wx = 0, wlock = 0;
  stage.addEventListener('wheel', function (e) {
    if (n < 2 || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (Date.now() < wlock) return;
    wx += e.deltaX;
    if (Math.abs(wx) > 50) { show(cur + (wx > 0 ? 1 : -1), true); wx = 0; wlock = Date.now() + 600; }
  }, { passive: false });
  var rt;
  window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { measure(); place(false); }, 60); });
  measure(); show(0, false);
})();
} catch (e) { console.error(e); }

try {
/* At the Game team colour (2026-12-10, extended 2026-12-11): adds a team-colour layer to the scroll photo (above its
   sand). It fades in while At the Game's top moves from 90% to 70% of the window, stays through Family, and fades to
   white while the Team Gear band's top does the same; the white layer fades back to sand as the band leaves. Without a
   Team Gear band it fades out at the end of Family (or At the Game). Dark colours get white text (html.atg26-dark).
   Styles: "At the Game team colour". */
(function () {
  var L = document.querySelector('.bg26'), g = document.getElementById('AT_THE_GAME');
  var gear = document.querySelector('#more > #the_gear'), endEl = document.getElementById('FAMILY') || g;
  var dot = document.querySelector('.hero26_eyebrow .hero26_dot');
  if (!L || !g || !dot) return;
  var m = getComputedStyle(dot).backgroundColor.match(/\d+(\.\d+)?/g);
  if (!m || m.length < 3 || (m[3] !== undefined && +m[3] === 0)) return;
  var c = m.slice(0, 3).map(Number);
  var lum = c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); })
    .reduce(function (a, v, i) { return a + v * [.2126, .7152, .0722][i]; }, 0);
  // 2026-12-13: white text only where it beats dark text on contrast (luminance under ~.2); mid-tone colours like
  // bright green, orange or sky blue keep dark text (was .35, which put white on colours it can't be read on)
  var dark = lum < .2, root = document.documentElement;
  var t = document.createElement('div'); t.className = 'bg26_team';
  t.style.backgroundColor = 'rgb(' + c.join(',') + ')';
  var w = document.createElement('div'); w.className = 'bg26_white';
  L.appendChild(w); L.appendChild(t);
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(x) { return x * x * (3 - 2 * x); }
  var queued = false, last = -1;
  function draw() {
    queued = false;
    var vh = window.innerHeight, r = g.getBoundingClientRect();
    function at(y) { return ease(clamp((vh * .9 - y) / (vh * .2))); }
    var a = at(r.top), b, wq = 0;
    if (gear) {
      var gr = gear.getBoundingClientRect();
      b = at(gr.top); wq = Math.min(1, b * 2) * (1 - at(gr.bottom));
    } else b = at(endEl.getBoundingClientRect().bottom);
    var q = a * (1 - b);
    w.style.opacity = wq.toFixed(3);
    root.classList.toggle('gear26-fading', !!gear);
    if (Math.abs(q - last) < .001) return;
    last = q; t.style.opacity = q.toFixed(3);
    root.classList.toggle('atg26-dark', dark && q > .5);
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(draw); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  draw();
})();
} catch (e) { console.error(e); }

try {
/* Row icons (2026-12-10): adds a line icon (same set and style as Essentials) in front of each row label in Getting
   There, Family and Seating, picked by the label's words. A label with no match gets no icon. Styles: "row icons". */
(function () {
  var P = {
    plane: '<path d="M8 1.5c.55 0 .9.5.9 1.15v3.6l5.1 3.05v1.4l-5.1-1.45v2.95l1.45 1.15v.9L8 13.6l-2.35.65v-.9L7.1 12.2V9.25L2 10.7V9.3l5.1-3.050v-3.6C7.1 2 7.45 1.5 8 1.5Z"/>',
    access: '<circle cx="8" cy="2.75" r="1.1"/><path d="M8 4.5v4.25h3.25l1.5 3.5M8 6.5h3M5.9 6.6a3.9 3.9 0 1 0 5.35 5.65"/>',
    car: '<path d="M2.25 9.25 3.5 5.5a1.5 1.5 0 0 1 1.4-1h6.2a1.5 1.5 0 0 1 1.4 1l1.25 3.75v3.25a.75.75 0 0 1-.75.75h-1a.75.75 0 0 1-.75-.75v-.75h-6.5v.75a.75.75 0 0 1-.75.75H3a.75.75 0 0 1-.75-.75ZM2.25 9.25h11.5"/><circle cx="5" cy="10.5" r=".4" fill="currentColor"/><circle cx="11" cy="10.5" r=".4" fill="currentColor"/>',
    train: '<rect x="3.5" y="1.75" width="9" height="9.5" rx="2"/><path d="M3.5 7h9"/><circle cx="6" cy="9.1" r=".35" fill="currentColor"/><circle cx="10" cy="9.1" r=".35" fill="currentColor"/><path d="M5.5 11.25 4 14.25M10.5 11.25l1.5 3M4.75 12.75h6.5"/>',
    phone: '<rect x="4.25" y="1.75" width="7.5" height="12.5" rx="1.75"/><path d="M7 11.75h2"/>',
    bike: '<circle cx="3.75" cy="10.75" r="2.5"/><circle cx="12.25" cy="10.75" r="2.5"/><path d="M3.75 10.75 6.25 6h4.5l1.5 4.75M6.25 6l2.25 4.75h-4.75M10.75 6l-.6-2h1.6M5.25 4.25h2"/>',
    star: '<path d="m8 1.75 1.9 3.85 4.25.6-3.08 3 .73 4.23L8 11.43l-3.8 2 .73-4.23-3.08-3 4.25-.6Z"/>',
    heart: '<path d="M8 13.75S2.25 10.35 2.25 6.35A3.1 3.1 0 0 1 8 4.6a3.1 3.1 0 0 1 5.75 1.75c0 4-5.75 7.4-5.75 7.4Z"/>',
    ticket: '<path d="M1.75 6.5V5h12.5v1.5a1.75 1.75 0 0 0 0 3.5v1.5H1.75V10a1.75 1.75 0 0 0 0-3.5Z"/><path d="M10 5v1.25M10 8.25v1M10 11.25v.25"/>',
    seat: '<path d="M4.5 8.5V3.25a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5V8.5"/><path d="M2.75 8.5h10.5v2.25H2.75zM4 10.75v3.5M12 10.75v3.5"/>',
    tag: '<path d="M1.75 8.25v-5.5a1 1 0 0 1 1-1h5.5l6 6-6.5 6.5Z"/><circle cx="5" cy="5" r=".75"/>',
    avoid: '<circle cx="8" cy="8" r="6.25"/><path d="m3.6 3.6 8.8 8.8"/>',
    sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.25v1.5M8 13.25v1.5M1.25 8h1.5M13.25 8h1.5M3.2 3.2l1.05 1.05M11.75 11.75l1.05 1.05M3.2 12.8l1.05-1.05M11.75 4.25l1.05-1.05"/>',
    cloud: '<path d="M4.5 12.5a2.75 2.75 0 0 1-.4-5.47A4 4 0 0 1 11.8 6a3.25 3.25 0 0 1 .2 6.5Z"/>',
    food: '<path d="M3.5 1.75v3a1.5 1.5 0 0 0 3 0v-3M5 1.75v12.5M11.75 14.25V1.75c-1.6.8-2.5 2.6-2.5 5.25 0 1.9.9 2.75 2.5 2.75"/>'
  };
  var RULES = [
    [/airport|fly/, 'plane'], [/access/, 'access'], [/driv|park/, 'car'], [/transit|train|subway|metro|bus/, 'train'],
    [/rideshare|uber|lyft|taxi/, 'phone'], [/walk|bike/, 'bike'], [/attraction|activit/, 'star'], [/family|kid/, 'heart'],
    [/ticket/, 'ticket'], [/best seat/, 'seat'], [/value|cheap|budget/, 'tag'], [/avoid/, 'avoid'], [/sun|shade/, 'sun'],
    [/weather|rain|cold/, 'cloud'], [/food|dining|snack|concession/, 'food']
  ];
  function icon(label) {
    var t = label.toLowerCase();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(t)) return P[RULES[i][1]];
    return null;
  }
  var labels = document.querySelectorAll('#GETTING_THERE .subsections_wrapper, #FAMILY .subsections_wrapper, #AT_THE_GAME .seating_details > h4');
  [].forEach.call(labels, function (el) {
    if (el.querySelector('.ov26_lic')) return;
    var p = icon(el.textContent || ''); if (!p) return;
    el.insertAdjacentHTML('afterbegin', '<svg class="ov26_lic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p.replace(/\/>/g, ' vector-effect="non-scaling-stroke"/>') + '</svg>');
    el.classList.add('has-ic');
  });
})();
} catch (e) { console.error(e); }

try {
/* Subnav ticket button takes team colour 1 (the eyebrow dot); if that colour is near black, colour 2 (the details dot). */
(function () {
  var b = document.querySelector('.subnav26_btn'); if (!b) return;
  function rgb(el) { var m = el && getComputedStyle(el).backgroundColor.match(/\d+(\.\d+)?/g); return m && m.length >= 3 && (m[3] === undefined || +m[3] > 0) ? m.slice(0, 3).map(Number) : null; }
  function lum(c) { return c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }).reduce(function (a, v, i) { return a + v * [.2126, .7152, .0722][i]; }, 0); }
  var c = rgb(document.querySelector('.hero26_eyebrow .hero26_dot'));
  if (!c || lum(c) < .03) c = rgb(document.querySelector('.hero26_details .hero26_dot')) || c;
  if (c) b.style.backgroundColor = 'rgb(' + c.join(',') + ')';
})();
} catch (e) { console.error(e); }

try {
/* Phone subnav: the head script builds the "Jump to" dropdown on DOMContentLoaded; this runs right after it. Copies the
   ticket button (already team-coloured above) to the foot of the menu, and shows the first section's name instead of
   "Sections" while you're above it. */
document.addEventListener('DOMContentLoaded', function () {
  var sub = document.querySelector('.subnav26'), menu = sub && sub.querySelector('.subnav26_jump_menu');
  var links = sub && sub.querySelector('.subnav26_links'), c = sub && sub.querySelector('.subnav26_jump_btn .c');
  if (!menu || !links || !c) return;
  var tk = sub.querySelector(':scope > .subnav26_btn');
  if (tk) menu.appendChild(tk.cloneNode(true));
  function fix() { if (!links.querySelector('a.w--current')) { var f = links.querySelector('a'); if (f) c.textContent = f.textContent; } }
  fix();
  new MutationObserver(fix).observe(links, { subtree: true, attributes: true, attributeFilter: ['class'] });
});
} catch (e) { console.error(e); }

/* ========== was: "Supporters" embed ========== */

try {
/* Supporters (2026-12-14): drops the empty last paragraph (a zero-width space) Webflow leaves in some of the rich
   text, so it doesn't add a blank line under the row. */
(function () {
  [].forEach.call(document.querySelectorAll('#supporters .supporters_section_description p'), function (p) {
    if (!p.textContent.replace(/[\s\u200b-\u200d\ufeff]/g, '') && !p.querySelector('img,a,iframe')) p.parentNode.removeChild(p);
  });
})();
} catch (e) { console.error(e); }
