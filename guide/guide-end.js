/* In the Stands — stadium guide (/overview/*) scripts that run at the very end of the page, after Swiper.
   Served from jsDelivr pinned to a commit; see README. Loaded from the guide template's footer custom code, right
   after the Swiper <script>. Was the inline footer code. Each part is wrapped in try/catch, as in guide.js. */

try {
document.querySelectorAll('.swiper.feature').forEach(function (el) {
  var wrapper = el.querySelector('.swiper-wrapper');
  var slides = wrapper ? [].slice.call(wrapper.querySelectorAll(':scope > .swiper-slide')) : [];

  // No stadium images: hide the whole carousel instead of leaving an empty band
  if (!slides.length) {
    (el.closest('.hero26_carousel') || el).style.display = 'none';
    return;
  }

  // Swiper's loop needs more slides than fit on screen, so repeat the set until there are at least 8.
  // A copied slide opens the original's lightbox, so the gallery doesn't show duplicates.
  var MIN_SLIDES = 8;
  while (wrapper.children.length < MIN_SLIDES) {
    slides.forEach(function (orig) {
      var copy = orig.cloneNode(true);
      copy.querySelectorAll('script').forEach(function (s) { s.remove(); });
      copy.addEventListener('click', function (e) {
        if (e.target.closest('.src26_btn')) return; // the photo credit button handles its own taps
        e.preventDefault();
        e.stopImmediatePropagation();
        var link = orig.querySelector('a') || orig;
        link.click();
      }, true);
      wrapper.appendChild(copy);
    });
  }

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var swiper = new Swiper(el, {
    speed: 750,
    loop: true,
    // first image sits in the middle, the rest repeat on both sides
    centeredSlides: true,
    slidesPerView: 'auto',
    grabCursor: true,
    // flicks glide with momentum, then the nearest image settles in the center
    freeMode: {
      enabled: true,
      sticky: true
    },
    autoplay: reduceMotion ? false : {
      delay: 5000,
      disableOnInteraction: false,
      pauseOnMouseEnter: true
    },
    mousewheel: {
      forceToAxis: true
    },
    keyboard: {
      enabled: true,
      onlyInViewport: true
    },
    navigation: {
      nextEl: el.parentElement.querySelector('.swiper-next') || '.swiper-next',
      prevEl: el.parentElement.querySelector('.swiper-prev') || '.swiper-prev'
    }
  });

  // Slide widths come from each image's real ratio, so re-measure as images finish loading
  // and re-center: on the first image until someone (or autoplay) has moved it, then on the current one
  // (re-measuring shuffles Swiper's loop order, so track the target image ourselves; slideToLoop is unreliable here)
  var moved = false, target = 0;
  swiper.on('sliderFirstMove navigationNext navigationPrev autoplay keyPress scroll', function () { moved = true; });
  swiper.on('transitionEnd', function () { if (moved) target = swiper.realIndex; });
  function recenter() {
    swiper.update();
    if (swiper.animating || swiper.touchEventsData.isTouched) return;
    // Swiper arranged the loop before the photos had their real widths, which can leave the centered image with
    // nothing to its left on a first visit. Re-arrange around the target image so it always has images on both sides.
    swiper.loopFix({ slideRealIndex: target });
    swiper.slideTo(swiper.getSlideIndexByData(target), 0, false);
  }
  el.querySelectorAll('img').forEach(function (img) {
    if (!img.complete) img.addEventListener('load', recenter, { once: true });
  });
  window.addEventListener('load', recenter, { once: true });
});
} catch (e) { console.error(e); }

try {
// Subnav: mark it once it's stuck to the top of the window, so it can turn solid over the page content
(function () {
  var subnav = document.querySelector('.subnav26');
  if (!subnav || !('IntersectionObserver' in window)) return;
  var marker = document.createElement('div');
  marker.style.cssText = 'height:1px;margin-bottom:-1px';
  subnav.parentElement.insertBefore(marker, subnav);
  new IntersectionObserver(function (entries) {
    var e = entries[0];
    subnav.classList.toggle('is-stuck', !e.isIntersecting && e.boundingClientRect.top < 0);
  }).observe(marker);
})();
} catch (e) { console.error(e); }

try {
/* Around the park: Bars & Restaurants + Lodging + Places of interest combined into one list beside a pinned map.
   Reads the existing CMS lists (still in the Designer, hidden once this runs). Pins come from each item's
   "Map coordinates" field; the stadium pin from the Overview's Latitude/Longitude.
   Places of interest come from the hidden #PLACES-OF-INTEREST list; only the ones whose Overview is this page are kept.
   The list is sorted closest first and shows the closest 8 until "Show all" is clicked (the map always shows every pin).
   Map: MapLibre GL + OpenFreeMap tiles (free, no key). */
(function () {
  var barsSec = document.getElementById('BARS-RESTAURANTS');
  var lodgeSec = document.getElementById('LODGING');
  var poiSec = document.getElementById('PLACES-OF-INTEREST');
  if (!barsSec && !lodgeSec) return;

  function txt(root, sel) { var e = root.querySelector(sel); return e ? e.textContent.trim() : ''; }
  function coords(s) {
    var m = (s || '').match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/);
    return m ? { lat: +m[1], lng: +m[2] } : null;
  }
  function read(sec, type) {
    if (!sec) return [];
    return [].map.call(sec.querySelectorAll('.collection-item---details'), function (it) {
      var wrap = it.querySelector('.collection_wrapper');
      // matching quotes, so file names with brackets in them, like "photo (1).jpg", stay whole
      var img = wrap && (wrap.getAttribute('style') || '').match(/url\((['"]?)(.*?)\1\)/);
      var c = coords(txt(it, '.nb26_data'));
      return {
        type: type, name: txt(it, '.listing_title'), dist: txt(it, '.distance_to_ballpark'), desc: txt(it, '.description_text'),
        detail: (it.querySelector('a[href]') || {}).getAttribute ? it.querySelector('a[href]').getAttribute('href') : '#',
        img: img && img[2] && img[2] !== 'none' ? img[2] : '', lat: c && c.lat, lng: c && c.lng,
        links: [].map.call(it.querySelectorAll('.external_link'), function (e) {
          var a = e.closest('a') || e; return { label: e.textContent.trim().replace(/\.com$/, ''), href: a.getAttribute('href') };
        }).filter(function (l) { return l.href && l.label; })
      };
    });
  }
  // Places of interest have no page of their own: everything shown in the details panel comes from these hidden fields
  var here = (location.pathname.match(/\/overview\/([^\/?#]+)/) || [])[1];
  function readSee() {
    if (!poiSec) return [];
    return [].map.call(poiSec.querySelectorAll('.poi26_item'), function (it) {
      function f(k) { var e = it.querySelector('[data-f="' + k + '"]'); return e && !e.classList.contains('w-dyn-bind-empty') ? e.textContent.trim() : ''; }
      var im = it.querySelector('img[data-f="img"]'), src = im && !im.classList.contains('w-dyn-bind-empty') ? im.getAttribute('src') : '';
      var c = coords(f('coords')), web = f('web');
      return {
        type: 'see', ov: f('ov'), name: txt(it, '.poi26_name'), cat: f('cat'), dist: f('dist'), desc: f('desc'), addr: f('addr'), credit: f('src'),
        detail: '#nearby', img: src && !/placeholder/.test(src) ? src : '', lat: c && c.lat, lng: c && c.lng,
        links: web ? [{ label: 'Website', href: web }] : []
      };
    }).filter(function (p) { return p.name && (!p.ov || !here || p.ov === here); });
  }
  var places = read(barsSec, 'eat').concat(read(lodgeSec, 'hotel'), readSee());
  if (!places.length) return;
  // closest first, whatever the kind (distances read like "0.3 miles" or "350 ft"; places without one go last)
  function miles(d) { var m = (d || '').match(/([\d.]+)\s*(ft|feet|mi|miles?)?/i); if (!m) return 1e9; return /^f/i.test(m[2] || '') ? +m[1] / 5280 : +m[1]; }
  places.sort(function (a, b) { return miles(a.dist) - miles(b.dist); });
  places.forEach(function (p, i) { p.i = i; p.hasPin = typeof p.lat === 'number' && !isNaN(p.lat); });
  var counts = { eat: 0, hotel: 0, see: 0 };
  places.forEach(function (p) { counts[p.type]++; });
  var kinds = ['eat', 'hotel', 'see'].filter(function (k) { return counts[k]; });

  var st = coords(txt(document, '#nb26-lat') + ',' + txt(document, '#nb26-lng'));
  var stadiumName = txt(document, '.subnav26_field') || txt(document, '.hero26_title') || 'Stadium';
  var isMLB = /MLB/i.test(txt(document, '.hero26_eyebrow'));

  var ICON = {
    eat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10"/><path d="M17 21V3c-2 1.5-3 4-3 7h3"/></svg>',
    hotel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 0 0-3-3h-7v6"/><circle cx="7" cy="11" r="2"/></svg>',
    see: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/></svg>',
    stadium: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><path d="M7 6.5c2 3 2 8 0 11M17 6.5c-2 3-2 8 0 11"/></svg>',
    // the ballpark is a map pin (point at the bottom) rather than a circle
    stadiumPin: '<svg viewBox="0 0 44 58" aria-hidden="true"><path d="M22 2C11 2 2 10.7 2 21.5 2 35.6 19.4 52.3 21 53.8a1.4 1.4 0 0 0 2 0C24.6 52.3 42 35.6 42 21.5 42 10.7 33 2 22 2z" fill="#181818" stroke="#fff" stroke-width="2.5"/>' +
      '<g transform="translate(10 9.5)" fill="none" stroke="#fff" stroke-width="1.6"><circle cx="12" cy="12" r="8"/><path d="M7 6.5c2 3 2 8 0 11M17 6.5c-2 3-2 8 0 11"/></g></svg>'
  };
  var CHIP = { eat: 'Bars &amp; Restaurants', hotel: 'Lodging', see: 'Places of interest' };
  var WHAT = { eat: ' bars &amp; restaurants', hotel: ' places to stay', see: ' places of interest' };
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function typeLabel(p) { return p.type === 'eat' ? 'Bar &amp; restaurant' : p.type === 'hotel' ? 'Hotel' : esc(p.cat || 'Place of interest'); }
  function distLabel(d) {
    if (!d) return '';
    d = d.replace(/^([\d.]+)$/, '$1 mi').replace(/\bmiles?\b/i, 'mi').replace(/\bfeet\b/i, 'ft');
    return d + ' to the ' + (isMLB ? 'ballpark' : 'stadium');
  }

  // build the section in place of the two old ones
  var sec = document.createElement('section');
  sec.className = 'nb26';
  sec.id = 'nearby';
  // chips toggle: pick one kind, or several (e.g. bars and lodging together); All clears the selection
  var chips = '<button type="button" class="nb26_chip" data-f="all" aria-pressed="true">All ' + places.length + '</button>';
  if (kinds.length > 1) kinds.forEach(function (k) {
    chips += '<button type="button" class="nb26_chip" data-f="' + k + '" aria-pressed="false"><i class="is-' + k + '"></i>' + CHIP[k] + ' ' + counts[k] + '</button>';
  });
  sec.innerHTML =
    '<div class="nb26_head"><h2 class="nb26_title">Places</h2><div class="nb26_chips">' + chips + '</div></div>' +
    '<div class="nb26_grid"><div class="nb26_list"><div class="nb26_status" aria-live="polite"></div></div>' +
    '<div class="nb26_mapwrap"><div class="nb26_map" role="region" aria-label="Map of nearby places"></div>' +
    '<button type="button" class="nb26_redo">Search this area</button></div></div><div class="nb26_after"></div>';
  (barsSec || lodgeSec).parentElement.insertBefore(sec, barsSec || lodgeSec);
  document.documentElement.classList.add('nb26-on');
  var list = sec.querySelector('.nb26_list'), status = sec.querySelector('.nb26_status');

  // keep the intro copy and the Hotels.com / Vrbo callouts from the old sections
  var after = sec.querySelector('.nb26_after');
  [barsSec, lodgeSec].forEach(function (s) {
    if (!s) return;
    var intro = s.querySelector('.overview_overview:not(.w-dyn-bind-empty)');
    if (intro && intro.textContent.trim()) list.insertBefore(intro, status);
  });
  if (lodgeSec) {
    var callouts = lodgeSec.querySelector('.hotels_callout_link_wrapper');
    if (callouts && callouts.parentElement) after.appendChild(callouts.parentElement);
  }

  places.forEach(function (p) {
    var c = document.createElement('article');
    c.className = 'nb26_card';
    c.dataset.type = p.type;
    // read by the details panel (head script)
    if (p.addr) c.dataset.addr = p.addr;
    if (p.cat) c.dataset.cat = p.cat;
    if (p.credit) c.dataset.credit = p.credit;
    c.innerHTML =
      '<a class="nb26_thumb' + (p.img ? '' : ' is-empty') + '" href="' + esc(p.detail) + '" tabindex="-1" aria-hidden="true"' +
      (p.img ? ' style="background-image:url(\'' + esc(p.img) + '\')"' : '') + '>' + (p.img ? '' : ICON[p.type]) + '</a>' +
      '<div class="nb26_body"><div class="nb26_type">' + ICON[p.type] + typeLabel(p) + '</div>' +
      '<a class="nb26_name" href="' + esc(p.detail) + '">' + esc(p.name) + '</a>' +
      (p.dist ? '<div class="nb26_dist">' + esc(distLabel(p.dist)) + '</div>' : '') +
      (p.desc ? '<p class="nb26_desc">' + esc(p.desc) + '</p>' : '') +
      (p.links.length ? '<div class="nb26_links">' + p.links.map(function (l) {
        return '<a href="' + esc(l.href) + '" target="_blank" rel="noopener' + (p.type === 'see' ? '' : ' sponsored') + '">' + esc(l.label) + ' ↗</a>';
      }).join('') + '</div>' : '') + '</div>';
    p.card = c;
    list.appendChild(c);
    if (p.img) { var probe = new Image(); probe.onerror = function () { var t = c.querySelector('.nb26_thumb'); t.classList.add('is-empty'); t.style.backgroundImage = 'none'; t.innerHTML = ICON[p.type]; }; probe.src = p.img; }
  });
  // the list starts with the closest few; this opens the rest
  var LIMIT = 8, expanded = false;
  var more = document.createElement('button');
  more.type = 'button';
  more.className = 'nb26_more';
  list.appendChild(more);
  more.addEventListener('click', function () { expanded = true; render(false); });

  // ---- filtering and the active card ----
  var on = {}, area = null, active = null, map = null;
  function picked() { return Object.keys(on); }
  function typeOn(t) { return !picked().length || !!on[t]; }
  function visible(p) { return typeOn(p.type) && (!area || (p.hasPin && area.contains([p.lng, p.lat]))); }
  function syncPins() {
    places.forEach(function (p) {
      if (!p.pin) return;
      p.pin.style.display = typeOn(p.type) ? '' : 'none';
      p.pin.classList.toggle('is-dim', !visible(p));
    });
  }
  function render(fit) {
    var shown = places.filter(visible);
    // cap the list at the closest few (not while "Search this area" is narrowing it, and not to hide just one or two)
    var capped = !area && !expanded && shown.length > LIMIT + 2;
    places.forEach(function (p) { p.card.style.display = 'none'; });
    shown.forEach(function (p, i) { if (!capped || i < LIMIT) p.card.style.display = ''; });
    syncPins();
    var k = picked(), what = k.length === 1 ? WHAT[k[0]] : ' places';
    status.innerHTML = area ? 'Showing ' + shown.length + ' in this area <button type="button" data-reset>Show all</button>'
      : capped ? 'Closest ' + LIMIT + ' of ' + shown.length + what : 'Showing ' + shown.length + what + ', closest first';
    more.hidden = !capped;
    more.innerHTML = 'Show all ' + shown.length + what;
    if (fit && map) fitTo(shown);
    if (shown[0]) setActive(shown[0], false);
  }
  function setActive(p, fromMap) {
    if (active === p) return;
    if (active) { active.card.classList.remove('is-active'); if (active.pin) { if (active.pin.classList.contains('has-img')) { active.pin.innerHTML = ICON[active.type]; active.marker.setOffset([0, 0]); } active.pin.classList.remove('is-active', 'has-img'); active.popup.remove(); } }
    active = p;
    p.card.classList.add('is-active');
    if (!map || !p.pin) return;
    p.pin.classList.add('is-active');
    // the active pin becomes one card: the place's photo with its name underneath (unless the photo failed to load,
    // in which case it keeps its icon and the name shows in the usual popup)
    var th = p.card.querySelector('.nb26_thumb');
    if (p.img && th && !th.classList.contains('is-empty')) {
      p.pin.innerHTML = '<span class="nb26_pinimg" style="background-image:url(&quot;' + esc(p.img).replace(/"/g, '%22') + '&quot;)"></span><span class="nb26_pincap">' + esc(p.name) + '</span>';
      p.pin.classList.add('has-img');
      // lift the card so its pointer's tip sits on the spot (9px pointer below the card)
      p.marker.setOffset([0, -(p.pin.offsetHeight / 2 + 9)]);
      p.popup.remove();
    } else p.popup.setLngLat([p.lng, p.lat]).addTo(map);
    var pt = map.project([p.lng, p.lat]), box = map.getContainer();
    if (!fromMap && (pt.x < 50 || pt.y < 50 || pt.x > box.clientWidth - 50 || pt.y > box.clientHeight - 50)) {
      var b = new maplibregl.LngLatBounds([p.lng, p.lat], [p.lng, p.lat]);
      if (st) b.extend([st.lng, st.lat]);
      map.fitBounds(b, { padding: 80, maxZoom: map.getZoom(), duration: 700 });
    }
  }
  // the first visible card below the sticky subnav (or below the map strip on phones) is the active one
  function pickActive() {
    var mw = sec.querySelector('.nb26_mapwrap');
    var stacked = getComputedStyle(sec.querySelector('.nb26_grid')).gridTemplateColumns.split(' ').length < 2;
    // the line is the bottom of the sticky chips (desktop) or of the map strip (stacked); a card is active once its top is
    // at or just below that line, so it never counts as active while it's hidden under the chips
    var ch = sec.querySelector('.nb26_chips');
    var line = stacked ? mw.getBoundingClientRect().bottom + 8 : (ch ? ch.getBoundingClientRect().bottom : 80) + 8;
    var best = null, bestTop = Infinity;
    places.forEach(function (p) {
      if (p.card.style.display === 'none') return;
      var r = p.card.getBoundingClientRect();
      if (r.top >= line - 24 && r.top < bestTop) { bestTop = r.top; best = p; }
    });
    if (best && bestTop < window.innerHeight * 0.75) setActive(best, false);
  }
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; var r = sec.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) pickActive(); });
  }, { passive: true });
  places.forEach(function (p) { p.card.addEventListener('mouseenter', function () { setActive(p, false); }); });
  sec.querySelectorAll('.nb26_chip').forEach(function (b) {
    b.addEventListener('click', function () {
      var f = b.dataset.f;
      if (f === 'all') on = {};
      else {
        if (on[f]) delete on[f]; else on[f] = 1;
        if (picked().length === kinds.length) on = {}; // every kind picked = All
      }
      area = null; expanded = false; sec.querySelector('.nb26_redo').classList.remove('show');
      sec.querySelectorAll('.nb26_chip').forEach(function (x) {
        x.setAttribute('aria-pressed', String(x.dataset.f === 'all' ? !picked().length : !!on[x.dataset.f]));
      });
      render(true);
    });
  });
  status.addEventListener('click', function (e) { if (e.target.matches('[data-reset]')) { area = null; render(true); } });
  render(false);

  // ---- the map, loaded only when the section gets close ----
  function fitTo(shown) {
    var pinned = shown.filter(function (p) { return p.hasPin; });
    // frame the stadium plus anything within ~1.2 miles, so far-off hotels don't zoom out to the whole city
    // (places of interest on their own are framed in full: they're spread out on purpose)
    var onlySee = pinned.every(function (p) { return p.type === 'see'; });
    var near = st && !onlySee ? pinned.filter(function (p) { return Math.abs(p.lat - st.lat) < 0.018 && Math.abs(p.lng - st.lng) < 0.024; }) : pinned;
    var pts = (near.length ? near : pinned).slice();
    if (st) pts.push(st);
    if (!pts.length) return;
    var b = new maplibregl.LngLatBounds([pts[0].lng, pts[0].lat], [pts[0].lng, pts[0].lat]);
    pts.forEach(function (p) { b.extend([p.lng, p.lat]); });
    map.fitBounds(b, { padding: 70, maxZoom: 16.5, duration: map.loaded() ? 600 : 0 });
  }
  function pinEl(type) { var el = document.createElement('div'); el.className = 'nb26_pin'; el.dataset.type = type; el.innerHTML = ICON[type]; return el; }
  function load(tag, attrs) {
    return new Promise(function (res, rej) { var el = document.createElement(tag); Object.keys(attrs).forEach(function (k) { el[k] = attrs[k]; }); el.onload = res; el.onerror = rej; document.head.appendChild(el); });
  }
  function initMap() {
    var center = st || places.filter(function (p) { return p.hasPin; })[0];
    if (!center) { sec.classList.add('nb26--nomap'); return; }
    map = new maplibregl.Map({ container: sec.querySelector('.nb26_map'), style: 'https://tiles.openfreemap.org/styles/positron', center: [center.lng, center.lat], zoom: 15, attributionControl: { compact: true } });
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    map.scrollZoom.disable(); // page scrolling never gets caught by the map; zoom with the buttons, pinch or double-click
    map.on('load', function () { if (map.getLayer('background')) map.setPaintProperty('background', 'background-color', '#f4f0e8'); });
    if (st) {
      var sp = document.createElement('div'); sp.className = 'nb26_pin nb26_stadiumpin'; sp.dataset.type = 'stadium'; sp.innerHTML = ICON.stadiumPin;
      sp.setAttribute('aria-label', stadiumName);
      new maplibregl.Marker({ element: sp, anchor: 'bottom' }).setLngLat([st.lng, st.lat])
        .setPopup(new maplibregl.Popup({ offset: { top: [0, 6], bottom: [0, -60], left: [22, -30], right: [-22, -30], 'top-left': [0, 6], 'top-right': [0, 6], 'bottom-left': [0, -60], 'bottom-right': [0, -60] }, closeButton: false }).setText(stadiumName)).addTo(map);
    }
    places.forEach(function (p) {
      if (!p.hasPin) return;
      p.pin = pinEl(p.type);
      p.pin.setAttribute('role', 'button');
      p.pin.setAttribute('aria-label', p.name);
      p.marker = new maplibregl.Marker({ element: p.pin }).setLngLat([p.lng, p.lat]).addTo(map);
      p.popup = new maplibregl.Popup({ offset: 20, closeButton: false, closeOnClick: false }).setText(p.name);
      p.pin.addEventListener('click', function (e) {
        e.stopPropagation();
        // a pin for a place past the first few opens the full list so its card exists to scroll to
        if (p.card.style.display === 'none' && typeOn(p.type)) { expanded = true; render(false); }
        setActive(p, true);
        p.card.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
      p.pin.addEventListener('mouseenter', function () { if (!p.pin.classList.contains('has-img')) p.popup.setLngLat([p.lng, p.lat]).addTo(map); });
      p.pin.addEventListener('mouseleave', function () { if (active !== p) p.popup.remove(); });
    });
    // a chip picked before the map loaded still applies to the new pins
    syncPins();
    var redo = sec.querySelector('.nb26_redo');
    map.on('moveend', function (e) { if (e.originalEvent) redo.classList.add('show'); });
    map.on('zoomend', function (e) { if (e.originalEvent) redo.classList.add('show'); });
    sec.querySelector('.maplibregl-ctrl-group').addEventListener('click', function () { setTimeout(function () { redo.classList.add('show'); }, 50); });
    redo.addEventListener('click', function () {
      area = map.getBounds(); redo.classList.remove('show'); render(false);
      if (sec.getBoundingClientRect().top < 0) list.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    var a = active; active = null;
    fitTo(places.filter(visible));
    if (a) setActive(a, true);
  }
  var started = false;
  function start() {
    if (started) return; started = true;
    (window.maplibregl ? Promise.resolve() : Promise.all([
      load('link', { rel: 'stylesheet', href: 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.css' }),
      load('script', { src: 'https://cdn.jsdelivr.net/npm/maplibre-gl@4.7.1/dist/maplibre-gl.js' })
    ])).then(initMap).catch(function () { sec.classList.add('nb26--nomap'); });
  }
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { io.disconnect(); start(); } }, { rootMargin: '800px 0px' });
    io.observe(sec);
  } else start();
})();
} catch (e) { console.error(e); }

try {
/* Page layout (2026-12): a short intro with "Read more", expandable Essentials with links to the full detail,
   and Featured Food & Drinks as a row of small cards. Styles are in the head ("ov26" block). */
(function () {
  // intro: the first paragraph, clamped to three lines, until "Read more"
  var ov = document.querySelector('.overview_wrapper'), text = ov && ov.querySelector('.overview_text');
  if (text && text.querySelector('p')) {
    ov.classList.add('ov26_lede', 'is-short');
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ov26_more';
    b.textContent = 'Read more';
    b.setAttribute('aria-expanded', 'false');
    text.parentNode.insertBefore(b, text.nextSibling);
    b.addEventListener('click', function () {
      var short = ov.classList.toggle('is-short');
      b.textContent = short ? 'Read more' : 'Show less';
      b.setAttribute('aria-expanded', String(!short));
    });
  }

  var bar = document.querySelector('.subnav26');
  // land just below the sticky subnav. The click stops here so Webflow's own anchor scroll (which would put the
  // section under the bar) doesn't also run; once the scroll stops, one nudge in case images above loaded mid-scroll.
  function go(e) {
    var a = e.currentTarget, t = document.getElementById(a.getAttribute('href').slice(1));
    if (!t) return;
    e.preventDefault();
    e.stopPropagation();
    function gap() { return t.getBoundingClientRect().top - (bar ? bar.getBoundingClientRect().height : 0) - 16; }
    window.scrollTo({ top: Math.max(0, window.pageYOffset + gap()), behavior: 'smooth' });
    if (history.replaceState) history.replaceState(history.state, '', a.getAttribute('href'));
    var last = -1, n = 0, stop = false;
    function cancel() { stop = true; }
    ['wheel', 'touchstart', 'keydown'].forEach(function (k) { window.addEventListener(k, cancel, { once: true, passive: true }); });
    (function settle() {
      setTimeout(function () {
        if (stop || ++n > 20) return;
        if (window.pageYOffset !== last) { last = window.pageYOffset; return settle(); }
        var off = gap();
        if (Math.abs(off) > 3) window.scrollTo({ top: Math.max(0, window.pageYOffset + off), behavior: 'smooth' });
      }, 200);
    })();
  }
  // Preserve the original CMS answers and optional notes. Only offer useful disclosures.
  var topics = {
    'best way there': ["What's the best way to get there?", 'transit', 'Public transit details'],
    'tickets': ['How do I access my tickets?'],
    'arrive by': ['When do gates open?', 'entry_policy', 'Entry policies'],
    'bag policy': ['What bags can I bring?', 'entry_policy', 'Full bag policy'],
    'food & water': ['Can I bring food or water?', 'entry_policy', 'Food and drink rules'],
    'parking': ['How much is parking?', 'driving', 'Driving and parking details']
  };
  var essentials = document.getElementById('essentials');
  if (essentials && !essentials.dataset.enhanced) {
    essentials.dataset.enhanced = 'true';
    var title = essentials.querySelector('.ess26_title');
    if (title) title.textContent = 'Gameday Essentials';
    var shown = 0;
    essentials.querySelectorAll('.ess26_card').forEach(function (card, index) {
      var label = card.querySelector('.ess26_label'), answer = card.querySelector('.ess26_answer');
      var key = label ? label.textContent.trim().toLowerCase() : '';
      if (['nearest airport', 'best value seats', 'closest hotel'].indexOf(key) !== -1 ||
          !answer || !answer.textContent.trim() || answer.classList.contains('w-dyn-bind-empty')) {
        card.hidden = true;
        return;
      }
      if (card.classList.contains('w-condition-invisible')) return;
      shown++;
      if (!Object.prototype.hasOwnProperty.call(topics, key)) return;
      var topic = topics[key], target = topic[1] && document.getElementById(topic[1]);
      label.textContent = topic[0];
      var note = card.querySelector('.ess26_note');
      var panel = document.createElement('div');
      panel.className = 'ess26_detail';
      panel.id = 'ess26-detail-' + index;
      if (note && !note.matches('.w-dyn-bind-empty,.w-condition-invisible') && note.textContent.trim() &&
          note.textContent.trim() !== answer.textContent.trim()) panel.appendChild(note);
      else if (note) note.hidden = true;
      if (target && target.offsetParent) {
        var link = document.createElement('a');
        link.className = 'ess26_go';
        link.href = '#' + topic[1];
        link.textContent = topic[2] + ' →';
        link.addEventListener('click', go);
        panel.appendChild(link);
      }
      if (!panel.childElementCount) return;
      var toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'ess26_toggle';
      toggle.setAttribute('aria-label', topic[0]);
      toggle.setAttribute('aria-controls', panel.id);
      toggle.setAttribute('aria-expanded', 'false');
      panel.hidden = true;
      toggle.addEventListener('click', function () {
        panel.hidden = !panel.hidden;
        toggle.setAttribute('aria-expanded', String(!panel.hidden));
      });
      card.append(toggle, panel);
    });
    if (!shown) essentials.hidden = true;
  }

  // Featured food & drinks: each name + description pair becomes a small card
  var rt = document.querySelector('#featured_food_and_drink .w-richtext');
  if (rt && rt.querySelector(':scope > h4')) {
    rt.classList.add('ov26_food');
    [].slice.call(rt.querySelectorAll(':scope > h4')).forEach(function (h) {
      var item = document.createElement('div');
      item.className = 'ov26_food_item';
      h.parentNode.insertBefore(item, h);
      item.appendChild(h);
      var n = item.nextElementSibling;
      while (n && n.tagName !== 'H4') { var next = n.nextElementSibling; item.appendChild(n); n = next; }
    });
  }
})();
} catch (e) { console.error(e); }

try {
(function () {
  var s = document.getElementById('OTHER_BALLPARK');
  var w = s && s.querySelector('.collection-list-wrapper-10'), l = w && w.querySelector('.collection-list-5');
  if (!l || !l.children.length) return;
  // full width: pad the row out to the window edges, measured from the page column (it isn't centered on every layout)
  function bleed() {
    var r = w.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    s.style.setProperty('--ob26-l', Math.max(0, Math.round(r.left)) + 'px');
    s.style.setProperty('--ob26-r', Math.max(0, Math.round(vw - r.right)) + 'px');
  }
  bleed();
  window.addEventListener('resize', bleed);
  // arrows: move one screenful of cards at a time; each one is disabled at its end of the row
  var h = s.querySelector('.section_heading');
  var svg = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>'; };
  var nav = document.createElement('div');
  nav.className = 'ob26_nav';
  nav.innerHTML = '<button type="button" class="ob26_btn" data-d="-1" aria-label="Previous ballparks">' + svg('M15 5l-7 7 7 7') + '</button>' +
    '<button type="button" class="ob26_btn" data-d="1" aria-label="Next ballparks">' + svg('M9 5l7 7-7 7') + '</button>';
  if (h) h.appendChild(nav);
  var btns = nav.querySelectorAll('button');
  function upd() {
    btns[0].disabled = l.scrollLeft < 4;
    btns[1].disabled = l.scrollLeft + l.clientWidth >= l.scrollWidth - 4;
    nav.style.visibility = btns[0].disabled && btns[1].disabled ? 'hidden' : '';
  }
  nav.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var step = l.children[0].getBoundingClientRect().width + 16;
    var per = Math.max(1, Math.floor((l.clientWidth - (parseFloat(getComputedStyle(l).paddingLeft) || 0)) / step));
    l.scrollBy({ left: +b.dataset.d * per * step });
  });
  l.addEventListener('scroll', function () { requestAnimationFrame(upd); }, { passive: true });
  window.addEventListener('resize', upd);
  upd();
})();
} catch (e) { console.error(e); }

try {
(function () {
  [].forEach.call(document.querySelectorAll('.image_source:not(.w-dyn-bind-empty)'), function (el) {
    var t = el.textContent.trim();
    if (!t) return;
    el.classList.add('src26');
    el.innerHTML = '<button type="button" class="src26_btn" aria-label="Photo source: ' + t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }) + '"><span class="src26_lbl">Source</span><span class="src26_tip" role="tooltip"></span></button>';
    el.querySelector('.src26_tip').textContent = t;
    var b = el.querySelector('.src26_btn');
    // tap (phones) toggles it; the click stops here so it doesn't also open the photo or follow the card's link
    b.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      var open = !b.classList.contains('is-open');
      [].forEach.call(document.querySelectorAll('.src26_btn.is-open'), function (x) { x.classList.remove('is-open'); });
      b.classList.toggle('is-open', open);
    });
  });
  document.addEventListener('click', function () {
    [].forEach.call(document.querySelectorAll('.src26_btn.is-open'), function (x) { x.classList.remove('is-open'); });
  });
})();
} catch (e) { console.error(e); }

/* Subnav: the team + stadium name links back to the top of the page.
   Webflow can't turn the existing div into a link, so swap it for an <a> with the same class. */
try {
(function () {
  var d = document.querySelector('div.subnav26_team');
  if (!d) return;
  var a = document.createElement('a');
  a.href = '#Top';
  a.className = d.className;
  a.title = 'Back to top';
  while (d.firstChild) a.appendChild(d.firstChild);
  d.parentNode.replaceChild(a, d);
  a.addEventListener('click', function (e) {
    e.preventDefault();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
})();
} catch (e) { console.error(e); }
