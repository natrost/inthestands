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
  var WHAT = { eat: ' bars &amp; restaurants', hotel: ' places to stay', see: ' places of interest' };
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function typeLabel(p) { return p.type === 'eat' ? 'Bar &amp; restaurant' : p.type === 'hotel' ? 'Hotel' : esc(p.cat || 'Place of interest'); }
  function distLabel(d) {
    if (!d) return '';
    d = d.replace(/^([\d.]+)$/, '$1 mi').replace(/\bmiles?\b/i, 'mi').replace(/\bfeet\b/i, 'ft');
    return d + ' to the ' + (isMLB ? 'ballpark' : 'stadium');
  }

  // Webflow owns the heading, filter labels and base card styles.
  var sec = document.getElementById('nearby');
  if (!sec) return;
  var preview = sec.querySelector('.places_style_preview');
  if (preview) preview.remove();
  sec.querySelectorAll('.nb26_chip[data-f]').forEach(function (label) {
    var key = label.dataset.f, all = key === 'all';
    if (!all && (kinds.length < 2 || kinds.indexOf(key) === -1)) {
      label.remove();
      return;
    }
    var button = document.createElement('button');
    button.type = 'button';
    button.className = label.className;
    button.dataset.f = key;
    button.setAttribute('aria-pressed', String(all));
    if (!all) {
      var marker = document.createElement('i');
      marker.className = 'is-' + key;
      button.appendChild(marker);
    }
    button.appendChild(document.createTextNode(label.textContent.trim() + ' ' + (all ? places.length : counts[key])));
    label.replaceWith(button);
  });
  sec.insertAdjacentHTML('beforeend',
    '<div class="nb26_grid"><div class="nb26_list"><div class="nb26_status" aria-live="polite"></div></div>' +
    '<div class="nb26_mapwrap"><div class="nb26_map" role="region" aria-label="Map of nearby places"></div>' +
    '<button type="button" class="nb26_redo">Search this area</button></div></div><div class="nb26_after"></div>');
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
  // Designer owns headings and questions. Match card behavior by data-essential.
  var topics = {
    transport: ['transit', 'Public transit details'],
    tickets: ['AT_THE_GAME', 'At the game'],
    arrival: ['entry_policy', 'Entry policies'],
    bags: ['entry_policy', 'Full bag policy'],
    food: ['entry_policy', 'Food and drink rules'],
    parking: ['driving', 'Driving and parking details']
  };
  var essentials = document.getElementById('essentials');
  if (essentials && !essentials.dataset.enhanced) {
    essentials.dataset.enhanced = 'true';
    var shown = 0;
    essentials.querySelectorAll('.ess26_card').forEach(function (card, index) {
      var label = card.querySelector('.ess26_label'), answer = card.querySelector('.ess26_answer');
      var key = card.getAttribute('data-essential');
      if (['airport', 'seats', 'hotel'].indexOf(key) !== -1 ||
          !answer || !answer.textContent.trim() || answer.classList.contains('w-dyn-bind-empty')) {
        card.hidden = true;
        return;
      }
      if (card.classList.contains('w-condition-invisible')) return;
      shown++;
      if (!Object.prototype.hasOwnProperty.call(topics, key)) return;
      var topic = topics[key], target = topic[0] && document.getElementById(topic[0]);
      var note = card.querySelector('.ess26_note');
      if (note && (note.matches('.w-dyn-bind-empty,.w-condition-invisible') ||
          !note.textContent.trim() || note.textContent.trim() === answer.textContent.trim())) note.hidden = true;
      // The question, answer and any brief supporting note remain visible in native Webflow.
      // A single semantic link covers the card and jumps to its relevant guide section.
      var eyebrow = card.querySelector('.ess26_eyebrow');
      if (eyebrow && target && target.offsetParent) {
        var link = document.createElement('a');
        link.className = 'ess26_go';
        link.href = '#' + topic[0];
        link.textContent = topic[1];
        link.setAttribute('aria-label', (label && label.textContent.trim() || 'Essentials') + ' — ' + topic[1]);
        link.addEventListener('click', go);
        eyebrow.appendChild(link);
      }
    });
    if (!shown) essentials.hidden = true;
  }

  // Featured food & drinks: group each CMS heading with its description and location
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

try {
/* Family: group existing CMS nodes by purpose, preserving links and optional content. */
(function () {
  var sec = document.getElementById('FAMILY');
  if (!sec || sec.classList.contains('fam26')) return;
  var stack = sec.querySelector('.ov26_row_stack') || sec.querySelector('.main_content');
  if (!stack) return;
  var P = {
    star: '<path d="m8 1.75 1.9 3.85 4.25.6-3.08 3 .73 4.23L8 11.43l-3.8 2 .73-4.23-3.08-3 4.25-.6Z"/>',
    bottle: '<path d="M6.25 1.75h3.5M6.75 1.75v1.5L5.5 5v8a1.25 1.25 0 0 0 1.25 1.25h2.5A1.25 1.25 0 0 0 10.5 13V5L9.25 3.25v-1.5M5.5 7.5h2M5.5 10h2"/>',
    baby: '<circle cx="8" cy="5" r="3.25"/><path d="M6.75 4.75h.01M9.25 4.75h.01M7 6.25c.6.4 1.4.4 2 0M3.5 14.25c.4-2.6 2.2-4 4.5-4s4.1 1.4 4.5 4"/>',
    stroller: '<path d="M2.25 3.25h1.5l2 6.75h6.5l1.25-4.5H5"/><path d="M8.5 5.5V2.25a4.5 4.5 0 0 1 4.5 3.25"/><circle cx="6" cy="12.75" r="1.25"/><circle cx="11.5" cy="12.75" r="1.25"/>',
    ear: '<path d="M2.75 9.5V8a5.25 5.25 0 0 1 10.5 0v1.5"/><rect x="1.75" y="9" width="3" height="4.5" rx="1"/><rect x="11.25" y="9" width="3" height="4.5" rx="1"/>',
    aid: '<rect x="1.75" y="3.75" width="12.5" height="9.5" rx="1.5"/><path d="M5.75 3.75V2.5h4.5v1.25M8 6.25v4.5M5.75 8.5h4.5"/>',
    bag: '<path d="M3 5.25h10l-.75 9h-8.5ZM5.75 5.25V4a2.25 2.25 0 0 1 4.5 0v1.25"/>',
    car: '<path d="M2.25 9.25 3.5 5.5a1.5 1.5 0 0 1 1.4-1h6.2a1.5 1.5 0 0 1 1.4 1l1.25 3.75v3.25a.75.75 0 0 1-.75.75h-1a.75.75 0 0 1-.75-.75v-.75h-6.5v.75a.75.75 0 0 1-.75.75H3a.75.75 0 0 1-.75-.75ZM2.25 9.25h11.5"/>',
    card: '<rect x="1.75" y="3.5" width="12.5" height="9" rx="1.5"/><path d="M1.75 6.5h12.5M4.25 10h2.5"/>',
    train: '<rect x="3.5" y="1.75" width="9" height="9.5" rx="2"/><path d="M3.5 7h9M5.5 11.25 4 14.25M10.5 11.25l1.5 3"/>',
    sun: '<circle cx="8" cy="8" r="2.75"/><path d="M8 1.25v1.5M8 13.25v1.5M1.25 8h1.5M13.25 8h1.5M3.2 3.2l1.05 1.05M11.75 11.75l1.05 1.05M3.2 12.8l1.05-1.05M11.75 4.25l1.05-1.05"/>',
    food: '<path d="M3.5 1.75v3a1.5 1.5 0 0 0 3 0v-3M5 1.75v12.5M11.75 14.25V1.75c-1.6.8-2.5 2.6-2.5 5.25 0 1.9.9 2.75 2.5 2.75"/>',
    ticket: '<path d="M1.75 6.5V5h12.5v1.5a1.75 1.75 0 0 0 0 3.5v1.5H1.75V10a1.75 1.75 0 0 0 0-3.5Z"/><path d="M10 5v1.25M10 8.25v1M10 11.25v.25"/>',
    tag: '<path d="M1.75 8.25v-5.5a1 1 0 0 1 1-1h5.5l6 6-6.5 6.5Z"/><circle cx="5" cy="5" r=".75"/>',
    seat: '<path d="M4.5 8.5V3.25a1.5 1.5 0 0 1 1.5-1.5h4a1.5 1.5 0 0 1 1.5 1.5V8.5"/><path d="M2.75 8.5h10.5v2.25H2.75zM4 10.75v3.5M12 10.75v3.5"/>',
    id: '<rect x="1.75" y="3.5" width="12.5" height="9" rx="1.5"/><circle cx="5.75" cy="7.25" r="1.25"/><path d="M3.75 10.5c.4-1 1.1-1.5 2-1.5s1.6.5 2 1.5M9.5 6.75h2.75M9.5 9h2"/>',
    bulb: '<path d="M6 11.5h4M6.5 14h3M8 1.75a4.25 4.25 0 0 0-2.5 7.7c.4.3.5.7.5 1.05v1h4v-1c0-.35.1-.75.5-1.05A4.25 4.25 0 0 0 8 1.75Z"/>',
    info: '<circle cx="8" cy="8" r="6.25"/><path d="M8 7.25v3.75M8 5h.01"/>'
  };
  var RULES = [
    [/nurs|lactat|feed/, 'bottle'], [/chang|diaper/, 'baby'], [/stroll|wagon/, 'stroller'], [/sensory|quiet|noise/, 'ear'],
    [/first aid|medical/, 'aid'], [/bag/, 'bag'], [/park/, 'car'], [/pay|cash/, 'card'], [/transit|getting there|train/, 'train'],
    [/sun|cool|heat|shade/, 'sun'], [/food|snack|eat/, 'food'], [/kids free|ticket|box office/, 'ticket'],
    [/deal|value|price|discount/, 'tag'], [/seat|booster/, 'seat'], [/child id|wristband|\bid\b/, 'id']
  ];
  var TIP = /^(tip|pro tip|important|note|seating tip|heads up|bag policy warning)$/i;
  function svg(name) {
    return '<svg class="ov26_lic fam26_ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      P[name].replace(/<(path|circle|rect)/g, '<$1 vector-effect="non-scaling-stroke"') + '</svg>';
  }
  function pick(title, fallback) {
    var t = (title || '').toLowerCase();
    for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(t)) return RULES[i][1];
    return fallback;
  }
  function shown(el) { return !!(el && el.getClientRects().length); }
  // Split a paragraph into { title, node }: a leading <strong> ending in ":" is the title, the rest stays in the node.
  function split(p) {
    var first = p.firstChild;
    while (first && first.nodeType === 3 && !first.textContent.trim()) first = first.nextSibling;
    if (!first || first.nodeType !== 1 || !/^(STRONG|B)$/.test(first.tagName)) return { title: null, node: p };
    var t = first.textContent.trim();
    if (!/:$/.test(t)) return { title: null, node: p };
    p.removeChild(first);
    var n = p.firstChild;
    while (n && n.nodeType === 3) { n.textContent = n.textContent.replace(/^[\s:]+/, ''); if (n.textContent) break; var x = n; n = n.nextSibling; p.removeChild(x); }
    return { title: t.replace(/:$/, '').trim(), node: p };
  }
  function cardEl(item, fallbackIcon) {
    var c = document.createElement('div'); c.className = item.title ? 'fam26_card' : 'fam26_card fam26_plain';
    var html = item.title ? svg(pick(item.title, fallbackIcon)) : '';
    if (item.title) html += '<h4 class="fam26_title">' + item.title.replace(/[<&]/g, function (ch) { return ch === '<' ? '&lt;' : '&amp;'; }) + '</h4>';
    c.innerHTML = html;
    var body = document.createElement('div'); body.className = 'fam26_body';
    body.appendChild(item.node); c.appendChild(body);
    return c;
  }
  function tipEl(item) {
    var c = document.createElement('div'); c.className = 'fam26_tip';
    c.innerHTML = svg('bulb');
    var body = document.createElement('div'); body.className = 'fam26_body';
    var lead = document.createElement('strong'); lead.textContent = item.title + ' ';
    item.node.insertBefore(lead, item.node.firstChild);
    body.appendChild(item.node); c.appendChild(body);
    return c;
  }
  var plan = document.createElement('div');
  plan.className = 'fam26_plan';
  var facts = document.createElement('div');
  facts.className = 'fam26_facts';
  var factOrder = ['ticket','stroller','bag','food'];
  var rows = [].slice.call(stack.querySelectorAll('.getting_there_content_wrapper'));
  rows.forEach(function (row) {
    if (!shown(row)) return;
    var labelEl = row.querySelector('.subsections_wrapper');
    var label = ((labelEl && labelEl.textContent) || '').toLowerCase();
    var items = [];
    [].forEach.call(row.querySelectorAll('.w-richtext'), function (rt) {
      if (!shown(rt)) return;
      [].slice.call(rt.children).forEach(function (el) {
        if (!(el.textContent || '').replace(/[\s‍]/g, '')) return;
        items.push(el.tagName === 'P' ? split(el) : { title: null, node: el });
      });
    });
    if (!items.length) return;
    var fallback = /attraction|activit/.test(label) ? 'star' : /food/.test(label) ? 'food' : /ticket/.test(label) ? 'ticket' : 'info';
    var grid = document.createElement('div'); grid.className = 'fam26_grid';
    var tips = [];
    items.forEach(function (it) {
      var title = it.title || '';
      var key = /^kids( are)? free$/i.test(title) ? 'ticket' : /^strollers?($| *\()/i.test(title) ? 'stroller' :
        /^(diaper )?bags?$/i.test(title) ? 'bag' : /^(outside )?food$/i.test(title) || (fallback === 'food' && !title && items.length === 1) ? 'food' : '';
      if (key && !facts.querySelector('[data-topic="' + key + '"]')) {
        if (!title) it.title = 'Food';
        var fact = cardEl(it, key);
        fact.className = 'fam26_fact';
        fact.dataset.topic = key;
        facts.appendChild(fact);
        if (items.length === 1 && row.id && (fallback === 'food' || fallback === 'ticket')) {
          fact.id = row.id; row.removeAttribute('id');
        }
        return;
      }
      if (it.title && TIP.test(it.title)) { tips.push(tipEl(it)); return; }
      var item = cardEl(it, fallback);
      if (fallback === 'info') item.className = 'fam26_facility' + (it.title ? '' : ' fam26_plain');
      grid.appendChild(item);
    });
    var n = grid.children.length;
    grid.setAttribute('data-count', n);
    if (!n && !tips.length) { row.classList.add('fam26_empty'); return; }
    [].forEach.call(row.children, function (ch) { if (ch !== labelEl) ch.classList.add('fam26_src'); });
    if (n) row.appendChild(grid);
    tips.forEach(function (t) { row.appendChild(t); });
    row.classList.add('fam26_row');
    if (fallback === 'info') grid.classList.add('fam26_directory');
    if (fallback === 'star') grid.classList.add('fam26_activities');
  });
  if (!stack.querySelector('.fam26_row') && !facts.children.length) return;
  if (facts.children.length) {
    factOrder.forEach(function (key) {
      var fact = facts.querySelector('[data-topic="' + key + '"]');
      if (fact) facts.appendChild(fact);
    });
    var heading = document.createElement('h3');
    heading.innerHTML = svg('info') + 'Before you go';
    plan.appendChild(heading);
    plan.appendChild(facts);
    stack.insertBefore(plan, stack.firstChild);
  }
  sec.classList.add('fam26');
})();
} catch (e) { console.error(e); }

try {
/* Getting There refresh (2026-12-17): leads with the ways to get there and keeps every row the same shape.
   - Rows go transit, driving, rideshare, walk & bike, airport; Accessibility becomes a callout at the end.
   - A summary strip at the top shows one key fact per way to get there; buttons filter the existing rows in place.
   - Each row's short CMS fields (Closest stop, Parking...) move into one facts line with short labels.
   - Transit, Driving and Walk & bike get a Directions button (Google Maps, from the Overview's latitude and
     longitude). The external links say which site they open.
   Webflow content is moved, not copied. Nothing changes if the section isn't there. Styles: "Getting There refresh". */
(function () {
  var sec = document.getElementById('GETTING_THERE');
  if (!sec || sec.classList.contains('gt26')) return;
  var stack = sec.querySelector('.ov26_row_stack');
  if (!stack) return;
  function row(id) { var r = document.getElementById(id); return r && stack.contains(r) && r.getClientRects().length ? r : null; }
  var R = { transit: row('transit'), driving: row('driving'), rideshare: row('rideshare'), walk_bike: row('walk_bike'),
    airport: row('airport'), accessibility: row('accessibility') };
  if (!R.transit && !R.driving) return;
  var SHORT = { 'closest transit stop/station': 'Closest stop', 'transit lines served': 'Lines', 'parking cost estimate': 'Parking',
    'walkability score': 'Walkability', 'best neighborhood to walk from': 'Walk from' };
  function clean(t) { return (t || '').replace(/\s+/g, ' ').replace(/:\s*$/, '').trim(); }
  function esc(t) { return t.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // "$30–$50 (private lots near ballpark)" -> ["$30–$50", "private lots near ballpark"]
  function splitParen(v) {
    var m = v.match(/^([^()]+?)\s*\(([^()]+)\)$/);
    return m ? [m[1], m[2]] : [v, ''];
  }
  var facts = {};
  Object.keys(R).forEach(function (id) {
    var r = R[id]; if (!r) return;
    var items = [].filter.call(r.querySelectorAll('.getting_there_title_item:not(.vert)'), function (it) { return it.getClientRects().length; });
    if (!items.length) return;
    var line = document.createElement('div'); line.className = 'gt26_facts';
    facts[id] = [];
    items.forEach(function (it) {
      var lab = it.querySelector('.text-block-56'); if (!lab) return;
      var key = clean(lab.textContent).toLowerCase();
      var val = clean([].map.call(it.children, function (c) { return c === lab ? '' : c.textContent; }).join(' '));
      if (!val) return;
      lab.textContent = SHORT[key] || clean(lab.textContent);
      it.classList.add('gt26_fact');
      line.appendChild(it);
      facts[id].push({ key: key, val: val });
    });
    var label = r.querySelector('.subsections_wrapper');
    if (line.children.length) r.insertBefore(line, label ? label.nextSibling : r.firstChild);
    [].forEach.call(r.querySelectorAll('.gettingthere_sidebyside'), function (s) { if (!s.children.length) s.classList.add('gt26_gone'); });
  });
  [].forEach.call(sec.querySelectorAll('.getting_there_title_item.vert > .text-block-56, .div-block-139-copy > .text-block-56'), function (l) {
    l.textContent = clean(l.textContent);
  });
  function fact(id, key) { var f = (facts[id] || []).filter(function (x) { return x.key === key; })[0]; return f ? f.val : ''; }

  // Directions (Google Maps) and clearer external links
  var lat = parseFloat((document.getElementById('nb26-lat') || {}).textContent);
  var lng = parseFloat((document.getElementById('nb26-lng') || {}).textContent);
  var hasLL = isFinite(lat) && isFinite(lng) && (lat || lng);
  var MODES = { transit: ['transit', 'Transit directions'], driving: ['driving', 'Driving directions'], walk_bike: ['walking', 'Walking directions'] };
  var ARROW = '<svg class="gt26_arrow" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 11 11 5M6 5h5v5"/></svg>';
  var ROUTE = '<svg class="gt26_route" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="4" cy="12" r="1.75"/><circle cx="12" cy="4" r="1.75"/><path d="M5.75 12H10a2 2 0 0 0 0-4H6a2 2 0 0 1 0-4h4.25"/></svg>';
  Object.keys(R).forEach(function (id) {
    var r = R[id]; if (!r) return;
    var ext = [].filter.call(r.querySelectorAll('a.external_link'), function (a) { return a.getClientRects().length; });
    if (!ext.length && !(hasLL && MODES[id])) return;
    var bar = document.createElement('div'); bar.className = 'gt26_links';
    if (hasLL && MODES[id]) {
      var d = document.createElement('a');
      d.className = 'gt26_dir';
      d.href = 'https://www.google.com/maps/dir/?api=1&destination=' + lat + ',' + lng + '&travelmode=' + MODES[id][0];
      d.target = '_blank'; d.rel = 'noopener';
      d.innerHTML = ROUTE + '<span>' + MODES[id][1] + '</span>';
      bar.appendChild(d);
    }
    ext.forEach(function (a) {
      var host = '';
      try { host = new URL(a.href).hostname.replace(/^www\./, ''); } catch (e) {}
      var txt = clean(a.textContent);
      txt = txt.charAt(0).toUpperCase() + txt.slice(1).toLowerCase();
      a.innerHTML = '<span>' + esc(txt) + '</span>' + (host ? '<span class="gt26_host">' + esc(host) + '</span>' : '') + ARROW;
      if (!a.target) { a.target = '_blank'; a.rel = 'noopener'; }
      a.classList.add('gt26_ext');
      bar.appendChild(a);
    });
    r.appendChild(bar);
  });

  // Order: the ways to get there first, then the airport, then Accessibility as a callout
  ['transit', 'driving', 'rideshare', 'walk_bike', 'airport', 'accessibility'].forEach(function (id) { if (R[id]) stack.appendChild(R[id]); });
  if (R.accessibility) R.accessibility.classList.add('gt26_callout');

  // CMS-driven recommendation and semantic shortcuts. All detail rows stay visible.
  var labels = {transit:'Public transit',driving:'Driving & parking',rideshare:'Rideshare',walk_bike:'Walk & bike'};
  var down = '<svg class="gt26_short_arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 5l10 10M7 15h8V7"/></svg>';
  var chooser = document.createElement('div'); chooser.className = 'gt26_chooser';
  var strip = document.createElement('nav'); strip.className = 'gt26_strip';
  strip.setAttribute('aria-label','Ways to get there');
  function addIcon(target,id) {
    var source = R[id] && R[id].querySelector('.ov26_row_label .ov26_lic');
    if (source) {
      var icon = source.cloneNode(true);
      icon.classList.add('gt26_short_icon');
      target.appendChild(icon);
    }
  }
  function tile(id, value, sub) {
    if (!R[id]) return;
    // Keep unusually long CMS values in their detailed sections. Prefer exact, short clauses to ellipses.
    var fallback = {transit:'Transit options',driving:'Parking options',rideshare:'Rideshare tips',walk_bike:'Walking & biking'};
    if (value && value.length > 48) {
      var clauses = value.split(/;\s+/);
      if (clauses.length > 1 && clauses[0].length <= 48) {
        value = clauses.shift();
        var remaining = clauses.join('; ');
        sub = [remaining,sub].filter(Boolean).join(' · ');
      } else {
        sub = value.length <= 90 ? value : sub;
        value = fallback[id];
      }
    }
    if (sub && sub.length > 90) sub = '';
    var a = document.createElement('a'); a.className = 'gt26_tile'; a.href = '#' + id;
    var head = document.createElement('span'); head.className = 'gt26_tile_head';
    addIcon(head,id);
    var label = document.createElement('span'); label.className = 'gt26_tile_k'; label.textContent = labels[id]; head.appendChild(label); a.appendChild(head);
    var v = document.createElement('span'); v.className = 'gt26_tile_v'; v.textContent = value || 'View details'; a.appendChild(v);
    if (sub && value) {
      var s = document.createElement('span'); s.className = 'gt26_tile_s'; s.textContent = sub; a.appendChild(s);
    }
    a.insertAdjacentHTML('beforeend',down);
    strip.appendChild(a);
  }
  var stop = splitParen(fact('transit','closest transit stop/station'));
  tile('transit',stop[0] || 'Transit options',stop[1] || fact('transit','transit lines served'));
  var park = splitParen(fact('driving','parking cost estimate'));
  tile('driving',park[0] || 'Parking options',park[1]);
  // Never promote an entire paragraph to a card headline. Keep the complete CMS copy in its detail row.
  var rideText = clean(R.rideshare && (R.rideshare.querySelector('.w-richtext') || {}).textContent);
  var ridePick = /pick[- ]?up/i.test(rideText), rideDrop = /drop[- ]?off/i.test(rideText);
  var rideTitle = ridePick && rideDrop ? 'Pickup & drop-off' : ridePick ? 'Pickup locations' : rideDrop ? 'Drop-off locations' : 'Rideshare tips';
  var firstSentence = (rideText.match(/^.*?[.!?](?:\s|$)/) || [rideText])[0].trim();
  tile('rideshare',rideTitle,firstSentence.length <= 76 ? firstSentence : '');
  var walk = fact('walk_bike','walkability score'), from = splitParen(fact('walk_bike','best neighborhood to walk from'))[0];
  tile('walk_bike',walk || 'Walking & biking',from && !/^not walkable/i.test(walk) ? 'From ' + from : '');
  var transport = document.querySelector('#essentials [data-essential="transport"]');
  var advice = transport && transport.querySelector('.ess26_answer'), note = transport && transport.querySelector('.ess26_note');
  function fieldText(el) {
    return el && !el.closest('[hidden],.w-condition-invisible,.w-dyn-bind-empty') ? clean(el.textContent) : '';
  }
  var rec = fieldText(advice), reason = fieldText(note);
  // Link a recommendation to a route only when the existing CMS answer unambiguously describes that mode.
  function recommendationRoute(t) {
    var hits = [];
    if (R.transit && /\b(transit|train|rail|trolley|tram|subway|metro|bus|shuttle|cta|bart|marta|mta|septa|lightrail|light rail|red line|blue line|green line|orange line|silver line|yellow line|purple line|gold line|commuter rail)\b/i.test(t)) hits.push('transit');
    if (R.driving && /\b(drive|driving|parking|park|car|garage)\b/i.test(t)) hits.push('driving');
    if (R.rideshare && /\b(rideshare|ride-share|uber|lyft|taxi)\b/i.test(t)) hits.push('rideshare');
    if (R.walk_bike && /\b(walk|walking|bike|biking|bicycle|cycling)\b/i.test(t)) hits.push('walk_bike');
    return hits.length === 1 ? hits[0] : '';
  }
  if (rec) {
    var route = recommendationRoute(rec);
    var intro = document.createElement('div'); intro.className = 'gt26_intro';
    if (route) addIcon(intro,route);
    var copy = document.createElement('div'); copy.className = 'gt26_pick_copy';
    var k = document.createElement('span'); k.className = 'gt26_pick_k'; k.textContent = 'Our pick'; copy.appendChild(k);
    var v = document.createElement('p'); v.className = 'gt26_pick_v'; v.textContent = rec; copy.appendChild(v);
    if (reason && reason !== rec) {
      var n = document.createElement('p'); n.className = 'gt26_pick_note'; n.textContent = reason; copy.appendChild(n);
    }
    intro.appendChild(copy);
    if (route) {
      var g = document.createElement('a'); g.className = 'gt26_pick_go'; g.href = '#' + route;
      g.textContent = labels[route] + ' details'; g.insertAdjacentHTML('beforeend', down); intro.appendChild(g);
    }
    chooser.appendChild(intro);
  }
  if (strip.children.length) {
    strip.dataset.count = String(strip.children.length);
    chooser.appendChild(strip);
  }
  if (chooser.children.length) stack.insertBefore(chooser, stack.firstChild);
  // Standard hash links, with the same sticky-header offset for keyboard and mouse users.
  chooser.addEventListener('click', function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button > 0) return;
    var target = R[link.hash.slice(1)]; if (!target) return;
    event.preventDefault(); event.stopPropagation();
    var heading = target.querySelector('.ov26_row_label');
    if (heading) { heading.setAttribute('tabindex','-1'); heading.focus({preventScroll:true}); }
    if (location.hash !== link.hash) history.pushState(history.state,'',link.hash);
    var bar = document.querySelector('.subnav26');
    var offset = bar ? bar.getBoundingClientRect().height + 20 : 84;
    window.scrollTo({top:Math.max(0,window.pageYOffset+target.getBoundingClientRect().top-offset),
      behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
  });
  // Keep the source Webflow heading and all bound content; a single body column avoids empty grid rows.
  Object.keys(R).forEach(function (id) {
    var r = R[id]; if (!r) return;
    var heading = r.querySelector(':scope > .ov26_row_label'); if (!heading) return;
    var body = document.createElement('div'); body.className = 'gt26_body';
    [].slice.call(r.children).forEach(function (ch) { if (ch !== heading) body.appendChild(ch); });
    r.appendChild(body); r.classList.add('gt26_row');
  });
  var first = [].filter.call(stack.children, function (c) { return c.classList.contains('getting_there_content_wrapper') && c.getClientRects().length; })[0];
  if (first) first.classList.add('gt26_first');
  sec.classList.add('gt26');
})();
} catch (e) { console.error(e); }

/* At the Game editorial sequence: entry policies first, then existing Unique carousel, flyover, seating, food and supporters. */
(function () {
  var sec = document.getElementById('AT_THE_GAME');
  if (!sec || sec.classList.contains('at26')) return;
  var head = sec.querySelector('.section_heading');
  if (!head) return;
  function vis(e) { return !!(e && e.getClientRects().length); }
  function clean(t) { return (t || '').replace(/\s+/g, ' ').trim(); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e; }
  var wrap = el('div', 'at26_wrap');

  var ep = document.getElementById('entry_policy');
  var epw = ep && ep.querySelector('.entry_policy_wrapper');
  if (epw && vis(ep)) {
    epw.classList.add('at26_entry');
    var tiles = [].filter.call(epw.children, function (c) { return c.classList.contains('entry_policy_details'); });
    var rank = { bag: 0, food: 1, drinks: 2 };
    tiles.sort(function (a, b) {
      var ka = clean((a.querySelector('h4') || {}).textContent).toLowerCase(), kb = clean((b.querySelector('h4') || {}).textContent).toLowerCase();
      return (ka in rank ? rank[ka] : 9) - (kb in rank ? rank[kb] : 9);
    });
    tiles.forEach(function (t) {
      t.classList.add('at26_card', 'at26_tile');
      // CMS rich text: bullet items begin with a bold "Allowed:", "Not allowed:" or "Note:".
      // Enhance only explicit editorial labels; older freeform policy text remains unchanged.
      t.querySelectorAll('.allowed_in_description li').forEach(function (li) {
        var label = li.querySelector(':scope > strong:first-child, :scope > b:first-child');
        if (!label) return;
        var status = { 'allowed:': 'allow', 'not allowed:': 'deny', 'note:': 'note' }[clean(label.textContent).toLowerCase()];
        if (!status) return;
        li.classList.add('at26_policy_item', 'at26_policy_' + status);
        label.classList.add('at26_policy_label');
        var marker = el('span', 'at26_policy_mark');
        marker.textContent = status === 'allow' ? '✓' : status === 'deny' ? '×' : '•';
        marker.setAttribute('aria-hidden', 'true');
        li.insertBefore(marker, li.firstChild);
      });
      epw.appendChild(t);
    });
    var info = sec.querySelector('a.atg_info');
    if (info && vis(info)) info.classList.add('at26_info');
    [].slice.call(epw.children).forEach(function (c) { if (c.tagName === 'A') { c.classList.add('at26_info'); ep.appendChild(c); } });
    if (info && vis(info) && info.parentNode !== ep) ep.appendChild(info);
    wrap.appendChild(ep);
  }

  var fly = document.getElementById('flyover');
  var vid = fly && fly.querySelector('.flyover_video');
  if (vid && vis(vid)) {
    var ifr = vid.querySelector('iframe'), thumb = '';
    try { thumb = new URL(ifr.src, location.href).searchParams.get('image') || ''; } catch (e) {}
    if (!/^https:\/\//.test(thumb)) thumb = '';
    var name = clean((fly.querySelector('.flyover_description') || {}).textContent);
    var fs = el('section', 'at26_flysec');
    var btn = el('button', 'at26_card at26_fly');
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span class="at26_thumb">' + (thumb ? '<img src="' + thumb + '" alt="">' : '') +
      '<span class="at26_play"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5v9l7-4.5z" fill="currentColor"/></svg></span></span>' +
      '<span class="at26_flytext"><span class="at26_flytitle">Watch the ballpark flyover</span>' +
      (name ? '<span class="at26_flysub"></span>' : '') + '</span>' +
      '<svg class="at26_chev" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>';
    if (name) btn.querySelector('.at26_flysub').textContent = 'A look at ' + name + ' and the area around it';
    var panel = el('div', 'at26_flyvid');
    panel.id = 'at26-flyvid';
    panel.hidden = true;
    btn.setAttribute('aria-controls', panel.id);
    panel.appendChild(vid);
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      panel.hidden = !open;
    });
    fs.appendChild(btn);
    fs.appendChild(panel);
    wrap.appendChild(fs);
  }

  var seat = document.getElementById('seating');
  var sw = seat && seat.querySelector('.seating_detail_wrapper');
  if (sw && vis(seat)) {
    // Keep each Webflow summary, explanation and embedded link together.
    var picks = el('div', 'at26_seats'), side = el('div', 'at26_choices'), notes = el('div', 'at26_notes');
    [].slice.call(sw.querySelectorAll(':scope > .seating_details')).forEach(function (r) {
      if (!vis(r)) return;
      var h = r.querySelector('h4'), kind = h && h.getAttribute('data-guide-icon');
      var summary = r.querySelector('.bold-text'), detail = r.querySelector('.allowed_in_description');
      if (!clean(summary && summary.textContent) && !clean(detail && detail.textContent)) { r.hidden = true; return; }
      var note = kind === 'sun' || kind === 'cloud';
      r.classList.add(note ? 'at26_note' : 'at26_seat');
      if (note) notes.appendChild(r);
      else if (kind === 'seat') { r.classList.add('at26_best'); picks.appendChild(r); }
      else side.appendChild(r);
    });
    if (side.children.length) picks.appendChild(side);
    if (picks.children.length) sw.appendChild(picks);
    if (notes.children.length) sw.appendChild(notes);
    sw.classList.add('at26_seating');
    wrap.appendChild(seat);
  }

  var food = document.getElementById('featured_food_and_drink');
  if (food && vis(food)) {
    [].forEach.call(food.querySelectorAll('.ov26_food_item'), function (it) {
      var p = it.querySelector('p'), h = it.querySelector('h4');
      if (!p || !h || !p.firstChild) return;
      // Match the CMS location prefix even when editors format the dash separately.
      var m = p.textContent.match(/^\s*([^\n]{2,140}?)\s+[-–—]\s+/);
      if (!m || !clean(m[1]) || !clean(p.textContent.slice(m[0].length))) return;
      var loc = clean(m[1]), left = m[0].length, node;
      var walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
      while ((node = walk.nextNode()) && left > node.length) left -= node.length;
      if (!node) return;
      var prefix = document.createRange();
      prefix.setStart(p, 0);
      prefix.setEnd(node, left);
      if (prefix.cloneContents().querySelector('a, img, video')) return;
      prefix.deleteContents();
      var t = p.firstChild;
      if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.charAt(0).toUpperCase() + t.nodeValue.slice(1);
      var s = el('span', 'at26_loc');
      s.textContent = loc;
      it.appendChild(s);
    });
    wrap.appendChild(food);
  }

  var sup = document.getElementById('supporters');
  if (sup && sec.contains(sup)) wrap.appendChild(sup);

  // Entry policies come first; preserve the full-width feature carousel immediately afterward.
  // Move existing DOM nodes only, keeping their event handlers, links and CMS content.
  var feature = document.getElementById('ballpark_features');
  var lead = feature && sec.contains(feature) && feature.classList.contains('sf26-on') && vis(feature);
  var preceding = head;
  if (lead) {
    if (ep && ep.parentNode === wrap) {
      var intro = el('div', 'at26_wrap at26_intro');
      intro.appendChild(ep);
      head.parentNode.insertBefore(intro, head.nextSibling);
      preceding = intro;
    }
    feature.classList.add('at26_lead');
    head.parentNode.insertBefore(feature, preceding.nextSibling);
    preceding = feature;
  }
  head.parentNode.insertBefore(wrap, preceding.nextSibling);
  sec.classList.add('at26');
})();

/* Sentence-case section row titles (2026-12-17): CMS labels arrive as "public transit" or "BAG"; show "Public transit", "Bag". */
(function () {
  var sel = '#GETTING_THERE .ov26_row_label, #AT_THE_GAME .ov26_row_label, #FAMILY .ov26_row_label, #FAMILY .fam26_plan h3, #AT_THE_GAME .at26_tile .entry_policy_titles';
  document.querySelectorAll(sel).forEach(function (h) {
    for (var n = h.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3 && n.textContent.trim()) {
        var t = n.textContent.replace(/^\s+/, '').toLowerCase();
        n.textContent = t.charAt(0).toUpperCase() + t.slice(1);
        return;
      }
    }
  });
})();
