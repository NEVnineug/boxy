/* BOXY — front-end behaviour (no dependencies). */
(function () {
  'use strict';
  var CFG = window.BOXY_CONFIG || {};
  var ROOT = document.body.getAttribute('data-root') || './';
  var IMG = CFG.imgHost || 'https://boxy.ua';
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- formatting ----------
  function fmt(n) {
    var r = Math.round(n * 100) / 100;
    var parts = r.toFixed(2).split('.');
    var i = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
    return parts[1] === '00' ? i : i + ',' + parts[1].replace(/0$/, '');
  }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function plural(n, a, b, c) { var m10 = n % 10, m100 = n % 100; if (m10 === 1 && m100 !== 11) return a; if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return b; return c; }
  function goods(n) { return n + ' ' + plural(n, 'товар', 'товари', 'товарів'); }
  function img(i, size) { return IMG + '/static/uploads/' + i + '-' + (size || '600x600') + '.jpg'; }

  var TIERS = [[5000, 20], [1000, 15], [100, 10], [50, 5]];
  function discount(q, ws) { if (!ws) return 0; for (var k = 0; k < TIERS.length; k++) if (q >= TIERS[k][0]) return TIERS[k][1]; return 0; }
  function nextTier(q, ws) { if (!ws) return null; for (var k = TIERS.length - 1; k >= 0; k--) if (q < TIERS[k][0]) return TIERS[k]; return null; }
  function unitPrice(p, q) { return Math.round(p.p * (1 - discount(q, p.w) / 100) * 100) / 100; }

  var use = function (n) { return '<svg class="i' + (n === 'arrow' ? ' arr' : '') + '" aria-hidden="true"><use href="' + ROOT + 'assets/img/icons.svg#' + n + '"/></svg>'; };
  var ICON = { cartAdd: use('cartAdd'), check: use('check'), percent: use('percent'), x: use('close'), bag: use('bag'), arrow: use('arrow'), ok: use('check'), sparkle: use('sparkle') };

  // Product card — mirrors card() in src/build.mjs
  // row: [id, slug, name, price, old, img, unit, ws, stock, isNew]
  function card(r) {
    var p = { id: r[0], s: r[1], n: r[2], p: r[3], o: r[4], i: r[5], u: r[6], w: r[7], st: r[8] };
    var url = ROOT + 'products/' + p.s + '/';
    var badges = (p.o ? '<span class="badge badge--sale">−' + Math.round((1 - p.p / p.o) * 100) + '%</span>' : '') + (r[9] ? '<span class="badge badge--new">Новинка</span>' : '');
    var ws = p.w ? '<p class="pcard__ws">' + ICON.percent + 'від 50 ' + esc(p.u) + ' — ' + fmt(p.p * 0.95) + ' грн</p>' : '';
    return '<article class="pcard"><a class="pcard__media" href="' + url + '" tabindex="-1" aria-hidden="true"><img src="' + img(p.i) + '" alt="" width="600" height="600" loading="lazy" decoding="async"></a>' +
      (badges ? '<div class="pcard__badges">' + badges + '</div>' : '') +
      '<div class="pcard__body"><h3 class="pcard__title"><a href="' + url + '">' + esc(p.n) + '</a></h3>' + ws +
      '<div class="pcard__foot"><div class="price' + (p.o ? ' price--sale' : '') + '">' + (p.o ? '<span class="price__old">' + fmt(p.o) + ' грн</span>' : '') + '<span class="price__now">' + fmt(p.p) + '<small>грн</small></span></div>' +
      '<button class="add" type="button" data-add="' + esc(JSON.stringify(p)) + '" aria-label="Додати в кошик: ' + esc(p.n) + '">' + ICON.cartAdd + '<span>У кошик</span></button></div></div></article>';
  }

  // ======================================================================
  // Cart store
  // ======================================================================
  var KEY = 'boxy_cart_v1';
  var Cart = {
    items: [],
    load: function () { try { this.items = JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { this.items = []; } },
    save: function () { try { localStorage.setItem(KEY, JSON.stringify(this.items)); } catch (e) {} document.dispatchEvent(new CustomEvent('cart:change')); },
    find: function (id) { for (var k = 0; k < this.items.length; k++) if (this.items[k].id === id) return this.items[k]; return null; },
    add: function (p, q) {
      q = Math.max(1, parseInt(q, 10) || 1);
      var it = this.find(p.id);
      if (it) it.q += q; else { it = { id: p.id, s: p.s, n: p.n, p: +p.p, o: +p.o || 0, i: p.i, u: p.u || 'шт', w: p.w ? 1 : 0, st: p.st, q: q }; this.items.push(it); }
      this.save(); return it;
    },
    set: function (id, q) { var it = this.find(id); if (!it) return; q = parseInt(q, 10); if (!(q > 0)) return this.remove(id); it.q = Math.min(q, 999999); this.save(); },
    remove: function (id) { this.items = this.items.filter(function (x) { return x.id !== id; }); this.save(); },
    clear: function () { this.items = []; this.save(); },
    count: function () { return this.items.length; },
    totals: function () {
      var full = 0, sum = 0;
      this.items.forEach(function (it) { full += it.p * it.q; sum += unitPrice(it, it.q) * it.q; });
      return { full: Math.round(full * 100) / 100, sum: Math.round(sum * 100) / 100, save: Math.round((full - sum) * 100) / 100 };
    }
  };
  Cart.load();
  window.addEventListener('storage', function (e) { if (e.key === KEY) { Cart.load(); document.dispatchEvent(new CustomEvent('cart:change')); } });

  function renderBadges(bump) {
    var n = Cart.count(), t = Cart.totals();
    $$('[data-cart-count]').forEach(function (el) {
      el.textContent = n; el.classList.toggle('has', n > 0);
      if (bump && !reduce) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
    $$('[data-cart-sum]').forEach(function (el) { el.textContent = fmt(t.sum) + ' грн'; });
  }

  function minbarHTML(sum) {
    var min = CFG.minOrder || 400, left = Math.max(0, min - sum), pct = Math.min(100, sum / min * 100);
    return { ok: left <= 0, html: (left > 0 ? 'До мінімального замовлення ще <b>' + fmt(left) + ' грн</b>' : '<b>Мінімальну суму замовлення досягнуто</b> — можна оформлювати') + '<div class="progress"><i style="width:' + pct + '%"></i></div>' };
  }
  function renderMinbars() {
    var t = Cart.totals(), m = minbarHTML(t.sum);
    $$('[data-minbar]').forEach(function (el) { el.innerHTML = m.html; el.classList.toggle('is-ok', m.ok); });
  }

  function emptyHTML() {
    return '<div class="cart-empty">' + ICON.bag + '<h3 class="h3">Кошик порожній</h3><p class="muted">Додайте коробки, пакети чи декор — гуртова знижка порахується автоматично.</p><a class="btn" href="' + ROOT + 'catalog/">Перейти до каталогу</a></div>';
  }
  function renderMini() {
    var box = $('[data-mini-cart]'); if (!box) return;
    var foot = $('[data-mini-foot]');
    if (!Cart.items.length) { box.innerHTML = emptyHTML(); if (foot) foot.hidden = true; return; }
    if (foot) foot.hidden = false;
    box.innerHTML = Cart.items.map(function (it) {
      var up = unitPrice(it, it.q), d = discount(it.q, it.w);
      return '<div class="mini-line" data-line="' + it.id + '"><img src="' + img(it.i, '207x207') + '" alt="" width="64" height="64" loading="lazy"><div>' +
        '<div class="mini-line__top"><a class="mini-line__name" href="' + ROOT + 'products/' + it.s + '/">' + esc(it.n) + '</a><button class="rm-x" type="button" data-rm="' + it.id + '" aria-label="Видалити">' + ICON.x + '</button></div>' +
        '<div class="mini-line__bot"><div class="qty qty--sm"><button type="button" data-step="-1" aria-label="Менше">−</button><input type="number" min="1" value="' + it.q + '" aria-label="Кількість" data-q><button type="button" data-step="1" aria-label="Більше">+</button></div>' +
        '<span><b>' + fmt(up * it.q) + ' грн</b>' + (d ? ' <span class="badge badge--soft">−' + d + '%</span>' : '') + '</span></div></div></div>';
    }).join('');
  }

  function renderCartPage() {
    var wrap = $('[data-cart-page]'); if (!wrap) return;
    var lines = $('[data-cart-lines]'), sumBox = $('[data-summary]'), form = $('[data-checkout]');
    if (!Cart.items.length) {
      if (form && form.getAttribute('data-done')) return;
      lines.innerHTML = emptyHTML(); sumBox.innerHTML = '<p class="muted">Поки що порожньо</p>';
      if (form) form.hidden = true; renderMinbars(); return;
    }
    if (form) form.hidden = false;
    lines.innerHTML = Cart.items.map(function (it) {
      var up = unitPrice(it, it.q), d = discount(it.q, it.w), nt = nextTier(it.q, it.w);
      return '<div class="line" data-line="' + it.id + '"><img src="' + img(it.i, '207x207') + '" alt="" width="88" height="88" loading="lazy"><div>' +
        '<a class="line__name" href="' + ROOT + 'products/' + it.s + '/">' + esc(it.n) + '</a>' +
        '<p class="line__meta">' + fmt(up) + ' грн/' + esc(it.u) + (d ? ' · <span class="ok">гуртова знижка −' + d + '%</span>' : (it.o ? ' · ціна розпродажу' : '')) + '</p>' +
        '<div class="line__ctl"><div class="qty qty--sm"><button type="button" data-step="-1" aria-label="Менше">−</button><input type="number" min="1" value="' + it.q + '" aria-label="Кількість" data-q><button type="button" data-step="1" aria-label="Більше">+</button></div><button class="line__rm" type="button" data-rm="' + it.id + '">Видалити</button></div></div>' +
        '<div class="line__sum"><b>' + fmt(up * it.q) + ' грн</b>' + (d ? '<s>' + fmt(it.p * it.q) + ' грн</s>' : '') + '</div>' +
        (nt ? '<p class="line__nudge">Ще <b>' + (nt[0] - it.q) + ' ' + esc(it.u) + '</b> — і ціна знизиться до <b>' + fmt(it.p * (1 - nt[1] / 100)) + ' грн</b> (−' + nt[1] + '%)</p>' : '') +
        '</div>';
    }).join('');
    var t = Cart.totals();
    sumBox.innerHTML = '<div class="summary__row"><span>Товари (' + Cart.count() + ')</span><span>' + fmt(t.full) + ' грн</span></div>' +
      (t.save > 0 ? '<div class="summary__row"><span>Гуртова знижка</span><span class="ok">−' + fmt(t.save) + ' грн</span></div>' : '') +
      '<div class="summary__row"><span>Доставка</span><span class="muted">за тарифами перевізника</span></div>' +
      '<div class="summary__row total"><span>До сплати</span><b>' + fmt(t.sum) + ' грн</b></div>';
    renderMinbars();
    var btn = $('[data-checkout-btn]');
    if (btn) btn.disabled = t.sum < (CFG.minOrder || 400);
  }

  function renderAll(bump) { renderBadges(bump); renderMini(); renderMinbars(); renderCartPage(); }
  document.addEventListener('cart:change', function () { renderAll(false); });
  renderAll(false);

  // qty / remove inside cart views (delegated)
  document.addEventListener('click', function (e) {
    var rm = e.target.closest('[data-rm]');
    if (rm) { Cart.remove(+rm.getAttribute('data-rm')); return; }
    var st = e.target.closest('[data-line] [data-step]');
    if (st) {
      var line = st.closest('[data-line]'), id = +line.getAttribute('data-line'), it = Cart.find(id);
      if (it) Cart.set(id, it.q + (+st.getAttribute('data-step')));
    }
  });
  document.addEventListener('change', function (e) {
    var q = e.target.closest('[data-line] [data-q]');
    if (q) Cart.set(+q.closest('[data-line]').getAttribute('data-line'), q.value);
  });

  // ---------- toast ----------
  var toastT;
  function toast(text) {
    var t = $('[data-toast]'); if (!t) return;
    $('[data-toast-text]', t).textContent = text;
    t.classList.add('is-on'); clearTimeout(toastT);
    toastT = setTimeout(function () { t.classList.remove('is-on'); }, 3200);
  }

  // add to cart buttons on cards
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-add]'); if (!b) return;
    e.preventDefault();
    var p; try { p = JSON.parse(b.getAttribute('data-add')); } catch (err) { return; }
    Cart.add(p, 1); renderBadges(true);
    b.classList.add('is-added'); b.innerHTML = ICON.check + '<span>Додано</span>';
    setTimeout(function () { b.classList.remove('is-added'); b.innerHTML = ICON.cartAdd + '<span>У кошик</span>'; }, 1400);
    toast('«' + (p.n.length > 42 ? p.n.slice(0, 40) + '…' : p.n) + '» у кошику');
  });

  // ======================================================================
  // Overlays: drawers, modals, mega menu
  // ======================================================================
  var lastFocus = null;
  function lock(on) { document.documentElement.style.overflow = on ? 'hidden' : ''; }
  function openLayer(el) {
    lastFocus = document.activeElement;
    el.classList.add('is-open'); el.setAttribute('aria-hidden', 'false'); lock(true);
    var f = el.querySelector('input:not([type=hidden]),button,a[href]');
    setTimeout(function () { if (f) f.focus({ preventScroll: true }); }, 60);
  }
  function closeLayer(el) {
    el.classList.remove('is-open'); el.setAttribute('aria-hidden', 'true');
    if (!$('.drawer.is-open,.modal.is-open')) lock(false);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  function closeAll() { $$('.drawer.is-open,.modal.is-open').forEach(closeLayer); closeMega(); }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-drawer-open]');
    if (o) { e.preventDefault(); closeAll(); var d = $('[data-drawer="' + o.getAttribute('data-drawer-open') + '"]'); if (d) { if (d.getAttribute('data-drawer') === 'cart') renderMini(); openLayer(d); } return; }
    var m = e.target.closest('[data-modal-open]');
    if (m) { e.preventDefault(); closeAll(); var md = $('[data-modal="' + m.getAttribute('data-modal-open') + '"]'); if (md) { resetForms(md); openLayer(md); } return; }
    var c = e.target.closest('[data-drawer-close],[data-modal-close]');
    if (c) { closeLayer(c.closest('.drawer,.modal')); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeAll();
    if (e.key === 'Tab') {
      var layer = $('.drawer.is-open .drawer__panel,.modal.is-open .modal__box'); if (!layer) return;
      var f = $$('a[href],button:not([disabled]),input:not([type=hidden]),select,textarea', layer).filter(function (x) { return x.offsetParent !== null; });
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });

  // mobile menu categories are cloned from the mega menu (keeps HTML small)
  var mg = $('[data-mnav-groups]');
  if (mg && !mg.children.length) {
    mg.innerHTML = $$('.mega__groups .mega__group').slice(0, -1).map(function (g, k) {
      return '<details' + (k === 0 ? ' open' : '') + '><summary>' + $('h3', g).textContent + use('chev') + '</summary><ul>' + $$('a', g).map(function (a) {
        var im = $('img', a), nm = a.querySelector('span').firstChild.textContent;
        return '<li><a href="' + a.getAttribute('href') + '">' + (im ? '<img src="' + im.getAttribute('src') + '" alt="" width="36" height="36" loading="lazy">' : '') + esc(nm) + '</a></li>';
      }).join('') + '</ul></details>';
    }).join('');
  }

  var mega = $('[data-mega]'), megaBtn = $('[data-mega-toggle]');
  function closeMega() { if (mega && mega.classList.contains('is-open')) { mega.classList.remove('is-open'); megaBtn.setAttribute('aria-expanded', 'false'); } }
  if (mega && megaBtn) {
    megaBtn.addEventListener('click', function () { var on = !mega.classList.contains('is-open'); mega.classList.toggle('is-open', on); megaBtn.setAttribute('aria-expanded', on); });
    document.addEventListener('click', function (e) { if (!e.target.closest('[data-mega],[data-mega-toggle]')) closeMega(); });
  }

  // sticky header shadow
  var hdr = $('[data-header]');
  if (hdr) {
    var onScroll = function () { hdr.classList.toggle('is-stuck', window.scrollY > 40); };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
  }

  // ======================================================================
  // Search
  // ======================================================================
  var INDEX = null, indexP = null;
  function loadIndex() {
    if (indexP) return indexP;
    indexP = fetch(ROOT + 'assets/data/search.json').then(function (r) { return r.json(); }).then(function (d) {
      INDEX = d.map(function (r) { return { r: [r[7], r[0], r[1], r[2], r[3], r[4], r[5], r[6], r[8], r[9]], k: norm(r[1]) }; });
      return INDEX;
    });
    return indexP;
  }
  function norm(s) {
    return String(s).toLowerCase().replace(/ё/g, 'е').replace(/['’ʼ"«»]/g, '').replace(/\s*[*×xх]\s*(?=\d)/g, '*').replace(/(\d)\s*[*×xх]\s*/g, '$1*').replace(/\s+/g, ' ').trim();
  }
  function query(q) {
    var n = norm(q); if (!n) return [];
    var toks = n.split(' ').filter(Boolean);
    var res = [];
    INDEX.forEach(function (x) {
      for (var k = 0; k < toks.length; k++) if (x.k.indexOf(toks[k]) < 0) return;
      var score = x.k.indexOf(toks[0]) === 0 ? 0 : 1;
      res.push({ x: x, s: score });
    });
    res.sort(function (a, b) { return a.s - b.s; });
    return res.map(function (o) { return o.x; });
  }
  function hilite(name, q) {
    var safe = esc(name), toks = q.trim().split(/\s+/).filter(function (t) { return t.length > 1 && !/[*×]/.test(t); });
    toks.forEach(function (t) { safe = safe.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>'); });
    return safe;
  }
  $$('[data-search]').forEach(function (form) {
    var input = $('input', form), drop = $('.search__drop', form), active = -1, timer;
    function hide() { drop.hidden = true; active = -1; }
    function show() {
      var q = input.value; if (q.trim().length < 2) return hide();
      loadIndex().then(function () {
        var res = query(q);
        if (!res.length) { drop.innerHTML = '<p class="search__empty">Нічого не знайшли за «' + esc(q) + '». <button class="link" type="button" data-modal-open="callback">Допоможіть підібрати</button></p>'; drop.hidden = false; return; }
        drop.innerHTML = res.slice(0, 7).map(function (x) {
          var r = x.r; return '<a class="sugg" href="' + ROOT + 'products/' + r[1] + '/"><img src="' + img(r[5], '207x207') + '" alt="" width="48" height="48" loading="lazy"><span class="sugg__name">' + hilite(r[2], q) + '</span><span class="sugg__price">' + fmt(r[3]) + ' грн</span></a>';
        }).join('') + '<a class="search__all" href="' + ROOT + 'search/?q=' + encodeURIComponent(q) + '">Усі результати (' + res.length + ') →</a>';
        drop.hidden = false; active = -1;
      });
    }
    input.addEventListener('focus', loadIndex, { once: true });
    input.addEventListener('input', function () { clearTimeout(timer); timer = setTimeout(show, 120); });
    input.addEventListener('keydown', function (e) {
      var items = $$('.sugg', drop); if (drop.hidden || !items.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault(); active = (active + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (el, k) { el.classList.toggle('is-active', k === active); });
      } else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); location.href = items[active].href; }
    });
    document.addEventListener('click', function (e) { if (!form.contains(e.target)) hide(); });
  });

  // search results page
  var sGrid = $('[data-search-grid]');
  if (sGrid) {
    var q = new URLSearchParams(location.search).get('q') || '';
    var sInput = $('[data-search-page] input'); if (sInput) sInput.value = q;
    if (q) {
      $('[data-search-title]').textContent = 'Пошук: «' + q + '»';
      document.title = 'Пошук: ' + q + ' — BOXY';
      loadIndex().then(function () {
        var res = query(q), shown = 0, STEP = 24;
        var count = $('[data-count]'), more = $('[data-more-wrap]');
        count.textContent = res.length ? 'Знайдено ' + goods(res.length) : '';
        $('[data-empty]').hidden = res.length > 0;
        function next() { sGrid.insertAdjacentHTML('beforeend', res.slice(shown, shown + STEP).map(function (x) { return card(x.r); }).join('')); shown += STEP; more.hidden = shown >= res.length; }
        next(); $('[data-more]').addEventListener('click', next);
      });
    }
  }

  // ======================================================================
  // Category listing: filter / sort / load more
  // ======================================================================
  var listing = $('[data-listing]');
  if (listing) {
    var dataEl = $('[data-products]', listing), all = [];
    try { all = JSON.parse(dataEl.textContent); } catch (e) {}
    all.forEach(function (r, k) { r.k = norm(r[2]); r.ord = k; });
    var grid = $('[data-grid]', listing), STEP = 24, shown = Math.min(STEP, all.length), view = all;
    var ctaHTML = (function () { var c = $('.pcard--cta', grid); return c ? c.outerHTML : ''; })();
    var fq = $('[data-f-q]', listing), fs = $('[data-f-sort]', listing), fsale = $('[data-f-sale]', listing);
    var countEl = $('[data-count]', listing), moreWrap = $('[data-more-wrap]', listing), shownEl = $('[data-shown]', listing), bar = $('[data-bar]', listing), empty = $('[data-empty]', listing);
    function compute() {
      var q = norm(fq.value), toks = q ? q.split(' ') : [], s = fs.value, onlySale = fsale.checked;
      view = all.filter(function (r) {
        if (onlySale && !r[4]) return false;
        for (var k = 0; k < toks.length; k++) if (r.k.indexOf(toks[k]) < 0) return false;
        return true;
      });
      var cmp = { asc: function (a, b) { return a[3] - b[3]; }, desc: function (a, b) { return b[3] - a[3]; }, name: function (a, b) { return a[2].localeCompare(b[2], 'uk'); }, 'new': function (a, b) { return (b[9] - a[9]) || (a.ord - b.ord); } }[s];
      view = view.slice().sort(cmp || function (a, b) { return a.ord - b.ord; });
    }
    function render(reset) {
      if (reset) { shown = Math.min(STEP, view.length); grid.innerHTML = ''; }
      var html = '';
      var start = reset ? 0 : grid.querySelectorAll('.pcard:not(.pcard--cta)').length;
      for (var k = start; k < shown; k++) { if (k === 7 && ctaHTML && !fq.value) html += ctaHTML; html += card(view[k]); }
      grid.insertAdjacentHTML('beforeend', html);
      countEl.textContent = view.length === all.length ? goods(all.length) : 'Знайдено ' + goods(view.length) + ' з ' + all.length;
      empty.hidden = view.length > 0;
      moreWrap.hidden = shown >= view.length;
      if (shownEl) shownEl.textContent = 'Показано ' + shown + ' з ' + view.length;
      if (bar) bar.style.width = Math.min(100, shown / Math.max(1, view.length) * 100) + '%';
    }
    var deb;
    fq.addEventListener('input', function () { clearTimeout(deb); deb = setTimeout(function () { compute(); render(true); }, 150); });
    fs.addEventListener('change', function () { compute(); render(true); });
    fsale.addEventListener('change', function () { compute(); render(true); });
    $('[data-more]', listing).addEventListener('click', function () { shown = Math.min(shown + STEP, view.length); render(false); });
    var activeChip = $('.subcats [aria-current="page"]');
    if (activeChip && activeChip.previousElementSibling) { var sc = activeChip.parentNode; sc.scrollLeft = activeChip.getBoundingClientRect().left - sc.getBoundingClientRect().left + sc.scrollLeft - 16; }
  }

  // ======================================================================
  // Product page
  // ======================================================================
  var pdp = $('[data-pdp]');
  if (pdp) {
    var P = JSON.parse(pdp.getAttribute('data-pdp'));
    var qIn = $('[data-qty-input]', pdp), tot = $('[data-total]', pdp), totQ = $('[data-tot-q]', pdp), nudge = $('[data-nudge]', pdp), unitEl = $('[data-unit-price]', pdp);
    var getQ = function () { return Math.max(1, Math.min(99999, parseInt(qIn.value, 10) || 1)); };
    var upd = function () {
      var q = getQ(), up = unitPrice(P, q), d = discount(q, P.w), nt = nextTier(q, P.w);
      tot.textContent = fmt(up * q) + ' грн'; totQ.textContent = q;
      unitEl.innerHTML = fmt(up) + '<small>грн/' + esc(P.u) + '</small>';
      $$('[data-tier]', pdp).forEach(function (tr) { tr.classList.toggle('is-on', +tr.getAttribute('data-tier') === (d ? [0, 50, 100, 1000, 5000][[0, 5, 10, 15, 20].indexOf(d)] : -1)); });
      if (nudge) nudge.innerHTML = nt ? ICON.sparkle + '<span>Додайте ще <b>' + (nt[0] - q) + ' ' + esc(P.u) + '</b> — і ціна знизиться до <b>' + fmt(P.p * (1 - nt[1] / 100)) + ' грн</b> (−' + nt[1] + '%).</span>' : ICON.check + '<span>Максимальна гуртова знижка <b>−20%</b> застосована.</span>';
    };
    $$('[data-qty]', pdp).forEach(function (b) { b.addEventListener('click', function () { qIn.value = Math.max(1, getQ() + (+b.getAttribute('data-qty'))); upd(); }); });
    qIn.addEventListener('input', upd); qIn.addEventListener('change', function () { qIn.value = getQ(); upd(); });
    var addPdp = function (e) {
      var q = getQ(); Cart.add(P, q); renderBadges(true);
      var b = e.currentTarget, html = b.innerHTML; b.innerHTML = ICON.check + ' Додано'; b.classList.add('is-added');
      setTimeout(function () { b.innerHTML = html; b.classList.remove('is-added'); }, 1400);
      toast(q + ' ' + P.u + ' додано в кошик');
    };
    $$('[data-add-pdp]').forEach(function (b) { b.addEventListener('click', addPdp); });
    var quick = $('[data-quick]', pdp);
    if (quick) quick.addEventListener('click', function () {
      var md = $('[data-modal="quick"]'); resetForms(md);
      $('[data-quick-product]', md).innerHTML = '<img src="' + img(P.i, '207x207') + '" alt=""><div><b>' + esc(P.n) + '</b><br>' + getQ() + ' ' + esc(P.u) + ' × ' + fmt(unitPrice(P, getQ())) + ' грн</div>';
      $('input[name=product]', md).value = P.n + ' (код ' + P.id + ')'; $('input[name=qty]', md).value = getQ();
      closeAll(); openLayer(md);
    });
    var zoom = $('[data-zoom]', pdp);
    if (zoom) {
      zoom.addEventListener('click', function () { zoom.classList.toggle('is-zoom'); });
      zoom.addEventListener('mousemove', function (e) { if (!zoom.classList.contains('is-zoom')) return; var r = zoom.getBoundingClientRect(); var i = $('img', zoom); i.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + '% ' + ((e.clientY - r.top) / r.height * 100) + '%'; });
      zoom.addEventListener('mouseleave', function () { zoom.classList.remove('is-zoom'); });
    }
    var buybar = $('[data-buybar]'), buybox = $('.buybox', pdp);
    if (buybar && buybox && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (en) { buybar.classList.toggle('is-on', !en[0].isIntersecting && en[0].boundingClientRect.top < 0); }).observe(buybox);
    }
    upd();
  }

  // ======================================================================
  // Wholesale calculator
  // ======================================================================
  $$('[data-calc]').forEach(function (c) {
    var pr = $('[data-calc-price]', c), qt = $('[data-calc-qty]', c), rg = $('[data-calc-range]', c), tiers = $$('[data-tiers] .tier');
    function upd(src) {
      var p = Math.max(0, parseFloat(String(pr.value).replace(',', '.')) || 0), q = Math.max(1, parseInt(qt.value, 10) || 1);
      if (src === 'range') { q = +rg.value; qt.value = q; } else rg.value = Math.min(6000, q);
      var d = discount(q, 1), up = p * (1 - d / 100), nt = nextTier(q, 1);
      $('[data-calc-unit]', c).textContent = fmt(up) + ' грн';
      $('[data-calc-total]', c).textContent = fmt(up * q) + ' грн';
      $('[data-calc-save]', c).textContent = d ? fmt(p * q - up * q) + ' грн (−' + d + '%)' : '0 грн';
      $('[data-calc-hint]', c).innerHTML = nt ? 'Ще <b>' + (nt[0] - q) + ' шт</b> — і знижка зросте до <b>−' + nt[1] + '%</b>' : 'Максимальна знижка <b>−20%</b>';
      tiers.forEach(function (t) { t.classList.toggle('is-on', d && +t.getAttribute('data-q') === [0, 50, 100, 1000, 5000][[0, 5, 10, 15, 20].indexOf(d)]); });
    }
    pr.addEventListener('input', upd); qt.addEventListener('input', upd); rg.addEventListener('input', function () { upd('range'); });
    upd();
  });

  // ======================================================================
  // Tabs + rails
  // ======================================================================
  $$('[data-tabs]').forEach(function (tl) {
    var tabs = $$('[role=tab]', tl);
    tabs.forEach(function (t) {
      t.addEventListener('click', function () {
        tabs.forEach(function (x) { var on = x === t; x.setAttribute('aria-selected', on); var p = document.getElementById(x.getAttribute('aria-controls')); if (p) p.hidden = !on; });
        syncRails();
      });
    });
  });
  function visibleRail(nav) { var sec = nav.closest('section'); return sec && $$('[data-rail]', sec).filter(function (r) { return r.offsetParent !== null; })[0]; }
  function syncRails() {
    $$('[data-rail-nav]').forEach(function (nav) {
      var r = visibleRail(nav); if (!r) return; var b = $$('button', nav);
      b[0].disabled = r.scrollLeft < 8; b[1].disabled = r.scrollLeft + r.clientWidth >= r.scrollWidth - 8;
    });
  }
  $$('[data-rail-nav]').forEach(function (nav) {
    $$('button', nav).forEach(function (b) {
      b.addEventListener('click', function () { var r = visibleRail(nav); if (r) r.scrollBy({ left: (+b.getAttribute('data-dir')) * r.clientWidth * 0.9, behavior: reduce ? 'auto' : 'smooth' }); });
    });
  });
  $$('[data-rail]').forEach(function (r) { r.addEventListener('scroll', function () { window.requestAnimationFrame(syncRails); }, { passive: true }); });
  window.addEventListener('resize', syncRails); syncRails();

  // ======================================================================
  // Reveal on scroll
  // ======================================================================
  var rv = $$('.rv');
  if ('IntersectionObserver' in window && !reduce) {
    var io = new IntersectionObserver(function (en) { en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('is-in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    rv.forEach(function (el) { io.observe(el); });
  } else rv.forEach(function (el) { el.classList.add('is-in'); });

  // holiday notices disappear after their date
  $$('[data-until]').forEach(function (el) { if (new Date() > new Date(el.getAttribute('data-until') + 'T23:59:59')) el.hidden = true; });
  if (new Date() > new Date('2027-01-02T23:59:59')) $$('[data-holiday]').forEach(function (el) { el.hidden = true; });

  // ======================================================================
  // Forms → leads
  // ======================================================================
  function formatPhone(v) {
    var d = v.replace(/\D/g, '');
    if (d.indexOf('380') === 0) d = d.slice(2); else if (d.indexOf('80') === 0) d = d.slice(1); else if (d && d[0] !== '0') d = '0' + d;
    d = d.slice(0, 10); if (!d) return '';
    var o = '+38 (' + d.slice(0, 3);
    if (d.length >= 3) o += ') ' + d.slice(3, 6);
    if (d.length >= 6) o += '-' + d.slice(6, 8);
    if (d.length >= 8) o += '-' + d.slice(8, 10);
    return o;
  }
  document.addEventListener('input', function (e) {
    if (e.target.matches('[data-phone]')) { var el = e.target, before = el.value; el.value = formatPhone(before); }
  });
  document.addEventListener('focusin', function (e) { if (e.target.matches('[data-phone]') && !e.target.value) e.target.value = '+38 (0'; });
  document.addEventListener('focusout', function (e) { if (e.target.matches('[data-phone]') && e.target.value.replace(/\D/g, '').length <= 3) e.target.value = ''; });

  // checkout delivery switch
  $$('[data-checkout] input[name=delivery]').forEach(function (r) {
    r.addEventListener('change', function () {
      var pick = r.value === 'Самовивіз', f = r.form;
      $('[data-np]', f).hidden = pick; $('[data-pickup]', f).hidden = !pick;
    });
  });

  function setErr(field, msg) {
    var wrap = field.closest('.field') || field.closest('label'); if (!wrap) return;
    wrap.classList.toggle('is-invalid', !!msg);
    var e = $('.field__err', wrap);
    if (msg) { if (!e) { e = document.createElement('span'); e.className = 'field__err'; wrap.appendChild(e); } e.textContent = msg; field.setAttribute('aria-invalid', 'true'); }
    else { if (e) e.remove(); field.removeAttribute('aria-invalid'); }
  }
  function validate(form) {
    var ok = true, first = null;
    $$('input,textarea,select', form).forEach(function (f) {
      if (f.type === 'hidden' || f.closest('[hidden]')) return;
      var msg = '';
      if (f.type === 'checkbox') { if (f.required && !f.checked) { msg = 'Потрібна ваша згода'; } }
      else if (f.required && !f.value.trim()) msg = 'Заповніть це поле';
      else if (f.matches('[data-phone]') && f.value && f.value.replace(/\D/g, '').length !== 12) msg = 'Вкажіть номер повністю: +38 (0XX) XXX-XX-XX';
      else if (f.type === 'email' && f.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.value)) msg = 'Перевірте e-mail';
      if (f.type !== 'checkbox') setErr(f, msg); else if (msg) toast(msg);
      if (msg) { ok = false; first = first || f; }
    });
    if (first) first.focus();
    return ok;
  }
  document.addEventListener('input', function (e) { var w = e.target.closest('.field.is-invalid'); if (w) setErr(e.target, ''); });

  var LABEL = { callback: 'Передзвонити', 'quick-order': 'Купити в 1 клік', order: 'Замовлення з сайту', wholesale: 'Гуртовий запит', custom: 'Виготовлення на замовлення', consult: 'Консультація', franchise: 'Анкета франчайзингу', feedback: 'Зворотний зв’язок' };
  var FIELD = { name: 'Ім’я', phone: 'Телефон', email: 'E-mail', city: 'Місто', branch: 'Відділення', pickup: 'Самовивіз', delivery: 'Доставка', payment: 'Оплата', message: 'Повідомлення', company: 'Компанія', size: 'Розмір', qty: 'Кількість', product: 'Товар', premises: 'Приміщення 150 м²', experience: 'Досвід' };

  function sendLead(type, data) {
    var payload = { type: type, label: LABEL[type] || type, page: location.href, sent: new Date().toISOString(), data: data };
    try { var log = JSON.parse(localStorage.getItem('boxy_leads') || '[]'); log.push(payload); localStorage.setItem('boxy_leads', JSON.stringify(log.slice(-20))); } catch (e) {}
    if (CFG.leadEndpoint) {
      return fetch(CFG.leadEndpoint, { method: 'POST', body: JSON.stringify(payload) }).then(function (r) { if (!r.ok && r.type !== 'opaque') throw new Error('HTTP ' + r.status); });
    }
    if (CFG.leadFallback === 'mailto' && CFG.leadEmail) {
      var lines = Object.keys(data).filter(function (k) { return k !== 'consent' && k !== 'cart' && data[k]; }).map(function (k) { return (FIELD[k] || k) + ': ' + data[k]; });
      if (data.cart) lines.push('', 'Товари:', data.cart);
      lines.push('', 'Сторінка: ' + location.href);
      var href = 'mailto:' + CFG.leadEmail + '?subject=' + encodeURIComponent('BOXY — ' + payload.label) + '&body=' + encodeURIComponent(lines.join('\n'));
      var a = document.createElement('a'); a.href = href.slice(0, 1900); a.style.display = 'none'; document.body.appendChild(a); a.click(); a.remove();
    }
    return Promise.resolve();
  }

  var origForms = new WeakMap();
  function resetForms(scope) { $$('form[data-lead]', scope).forEach(function (f) { if (origForms.has(f)) { f.innerHTML = origForms.get(f); origForms.delete(f); } }); }

  document.addEventListener('submit', function (e) {
    var form = e.target.closest('form[data-lead]'); if (!form) return;
    e.preventDefault();
    if (!validate(form)) return;
    var type = form.getAttribute('data-lead'), data = {};
    new FormData(form).forEach(function (v, k) { data[k] = String(v).trim(); });
    if (type === 'order') {
      var t = Cart.totals();
      if (!Cart.items.length) { toast('Кошик порожній'); return; }
      if (t.sum < (CFG.minOrder || 400)) { toast('Мінімальна сума замовлення — ' + (CFG.minOrder || 400) + ' грн'); return; }
      data.cart = Cart.items.map(function (it) { return '• ' + it.n + ' (код ' + it.id + ') — ' + it.q + ' ' + it.u + ' × ' + fmt(unitPrice(it, it.q)) + ' грн = ' + fmt(unitPrice(it, it.q) * it.q) + ' грн'; }).join('\n') + '\nРазом: ' + fmt(t.sum) + ' грн' + (t.save > 0 ? ' (знижка ' + fmt(t.save) + ' грн)' : '');
      data.total = t.sum;
      data.items = Cart.items.map(function (it) { return { id: it.id, name: it.n, qty: it.q, price: unitPrice(it, it.q) }; });
    }
    var btn = $('button[type=submit]', form); btn.classList.add('is-loading');
    sendLead(type, data).then(function () {
      origForms.set(form, form.innerHTML);
      var num = type === 'order' ? 'B' + Date.now().toString().slice(-6) : '';
      form.innerHTML = '<div class="form-success" role="status"><div class="form-success__ico">' + ICON.ok + '</div><h3>' + esc(form.getAttribute('data-success') || 'Дякуємо!') + '</h3>' +
        (num ? '<p>Номер заявки: <b>' + num + '</b></p>' : '') + '<p>' + esc(form.getAttribute('data-success-text') || '') + '</p>' +
        (type === 'order' ? '<a class="btn" href="' + ROOT + 'catalog/">Продовжити покупки</a>' : '') + '</div>';
      if (type === 'order') { form.setAttribute('data-done', '1'); Cart.clear(); $('[data-cart-lines]').innerHTML = ''; $('[data-summary]').innerHTML = '<p class="muted">Замовлення оформлено</p>'; window.scrollTo({ top: form.offsetTop - 100, behavior: reduce ? 'auto' : 'smooth' }); }
    }).catch(function () {
      btn.classList.remove('is-loading');
      toast('Не вдалося надіслати. Зателефонуйте: +380 67 334 1513');
    });
  });
})();
