// BOXY static site generator.
//   node src/build.mjs            -> preview build (noindex) into ./docs
//   node src/build.mjs --prod     -> production build (indexable)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { I, icon, rainbow, dieline, setIconRoot, SPRITE } from './lib/icons.mjs';
import { SITE, ROOMS, TIERS, PROGRAM, HOLIDAY, GROUPS, COLLECTIONS, tel, mapUrl } from './lib/data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'docs');
const PROD = process.argv.includes('--prod');
const VER = Date.now().toString(36);
const IMG_HOST = 'https://boxy.ua';

const raw = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/catalog.json'), 'utf8'));
const P = raw.products;
for (const [slug, p] of Object.entries(P)) p.slug = slug;

// ---------- category model ----------
const NAME_FIX = {
  'podarunkovi-sertifikati': 'Подарункові сертифікати', // was mislabeled "Коробки на піцу" on the old site
  'tovar-tizhnya': 'Гофроящики та поштові коробки',
  'strichki-5': 'Стрічки та шпагати',
  'napovnyuvach-tishyu': 'Наповнювач і тішью',
  'listivki-birki': 'Листівки та бірки',
  'boxes': 'Подарункові коробки з гофрокартону',
  'cardboard': 'Упаковка для кондитерів',
};
const CATS = raw.categories.map((c) => ({ ...c, name: NAME_FIX[c.slug] || c.name, origName: c.name }));
const CAT = Object.fromEntries(CATS.map((c) => [c.slug, c]));
for (const c of CATS) {
  c.items = c.products.filter((s) => P[s]);
  const prices = c.items.map((s) => P[s].price).filter(Boolean);
  c.min = prices.length ? Math.min(...prices) : 0;
  c.cover = c.items.map((s) => P[s]).find((p) => p.img)?.img;
  for (const sc of c.subs) {
    sc.items = sc.products.filter((s) => P[s]);
    const pr = sc.items.map((s) => P[s].price).filter(Boolean);
    sc.min = pr.length ? Math.min(...pr) : 0;
  }
}
// make sure the gift certificates sit somewhere in the menu groups
const grouped = new Set(GROUPS.flatMap((g) => g.cats));
for (const c of CATS) if (!grouped.has(c.slug)) GROUPS[3].cats.push(c.slug);
const SALE = raw.sale.filter((s) => P[s]);
const TOTAL = Object.keys(P).length;
const MIN_PRICE = Math.min(...Object.values(P).map((p) => p.price).filter((x) => x >= 1));

// ---------- helpers ----------
const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmt = (n) => {
  const r = Math.round(n * 100) / 100;
  let [i, d] = r.toFixed(2).split('.');
  i = i.replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  return d === '00' ? i : `${i},${d.replace(/0$/, '')}`;
};
const plural = (n, one, few, many) => {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return one;
  if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
  return many;
};
const goods = (n) => `${n} ${plural(n, 'товар', 'товари', 'товарів')}`;
const img = (p) => IMG_HOST + p.img;
const thumb = (p) => IMG_HOST + p.img.replace('-600x600', '-207x207');
const short = (p) => p.img.replace('/static/uploads/', '').replace('-600x600.jpg', '');
// JSON for data-* attributes; emitted inside single quotes so double quotes need no escaping
const pdata = (p) => JSON.stringify({ id: p.id, s: p.slug, n: p.name, p: p.price, o: p.old || 0, i: short(p), u: p.unit, w: p.ws && !p.old ? 1 : 0, st: p.stock }).replace(/&/g, '&amp;').replace(/'/g, '&#39;').replace(/</g, '&lt;');
const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);

function write(rel, html) {
  const file = path.join(OUT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}
function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    if (fs.statSync(s).isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

// ---------- components ----------
function card(p, R, opts = {}) {
  const url = `${R}products/${p.slug}/`;
  const badges = [p.old ? `<span class="badge badge--sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : '', p.new ? '<span class="badge badge--new">Новинка</span>' : ''].join('');
  const ws = p.ws && !p.old ? `<p class="pcard__ws">${I.percent}від 50 ${p.unit} — ${fmt(p.price * 0.95)} грн</p>` : '';
  const H = opts.h || 'h3';
  return `<article class="pcard">
<a class="pcard__media" href="${url}" tabindex="-1" aria-hidden="true"><img src="${img(p)}" alt="" width="600" height="600" loading="lazy" decoding="async"></a>
${badges ? `<div class="pcard__badges">${badges}</div>` : ''}
<div class="pcard__body"><${H} class="pcard__title"><a href="${url}">${esc(p.name)}</a></${H}>${ws}
<div class="pcard__foot"><div class="price${p.old ? ' price--sale' : ''}">${p.old ? `<span class="price__old">${fmt(p.old)} грн</span>` : ''}<span class="price__now">${fmt(p.price)}<small>грн</small></span></div>
<button class="add" type="button" data-add='${pdata(p)}' aria-label="Додати в кошик: ${esc(p.name)}">${I.cartAdd}<span>У кошик</span></button></div></div>
</article>`;
}

const ctaCard = (R) => `<article class="pcard pcard--cta">
${dieline('dieline')}
<div><h3>Не знайшли потрібний розмір?</h3><p style="margin-top:8px">Виготовимо коробку за вашими параметрами: розмір, конструкція, щільність, марка картону.</p></div>
<a class="btn btn--yellow btn--sm" href="${R}pages/custom/">Прорахувати замовлення ${I.arrow}</a>
</article>`;

const crumbs = (R, items) => `<nav class="crumbs container" aria-label="Хлібні крихти"><ol>
<li><a href="${R}">Головна</a></li>${items.map(([href, t], i) => i === items.length - 1 ? `<li aria-current="page">${esc(t)}</li>` : `<li><a href="${R}${href}">${esc(t)}</a></li>`).join('')}
</ol></nav>`;
const crumbsLd = (items) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['', 'Головна'], ...items].map(([href, name], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE.url}/${href}` })),
});

const field = (name, label, { type = 'text', req = false, ph = '', auto = '', full = false, attrs = '' } = {}) =>
  `<label class="field"${full ? ' style="grid-column:1/-1"' : ''}><span>${label}${req ? ' <em>*</em>' : ''}</span><input class="input" type="${type}" name="${name}"${req ? ' required' : ''}${ph ? ` placeholder="${ph}"` : ''}${auto ? ` autocomplete="${auto}"` : ''}${type === 'tel' ? ' inputmode="tel" data-phone' : ''} ${attrs}></label>`;
const consent = (R) => `<label class="check"><input type="checkbox" name="consent" required checked> <span>Погоджуюсь з <a href="${R}pages/privacy-policy/">політикою конфіденційності</a></span></label>`;

const leadForm = (R, type, { title = '', btn = 'Надіслати', fields = '', note = 'Відповімо в робочий час — пн–пт', card: isCard = true, success = 'Дякуємо! Заявку отримано.', successText = 'Менеджер BOXY зв’яжеться з вами найближчим часом.' } = {}) => `<form class="form${isCard ? ' form--card' : ''}" data-lead="${type}" novalidate data-success="${esc(success)}" data-success-text="${esc(successText)}">
${title ? `<h3 class="h3">${title}</h3>` : ''}
${fields}
${consent(R)}
<button class="btn btn--lg btn--block" type="submit">${btn} ${I.arrow}</button>
${note ? `<p class="form__note">${note}</p>` : ''}
</form>`;

// ---------- layout ----------
const megaGroups = (R) => GROUPS.map((g) => `<div class="mega__group"><h3>${g.title}</h3><ul>${g.cats.map((s) => CAT[s]).filter(Boolean).map((c) => `<li><a href="${R}categories/${c.slug}/">${c.cover ? `<img src="${IMG_HOST + c.cover.replace('-600x600', '-207x207')}" alt="" width="40" height="40" loading="lazy">` : ''}<span>${esc(c.name)}<small>${goods(c.items.length)}</small></span></a></li>`).join('')}</ul></div>`).join('');

function header(R, active) {
  const cur = (k) => (active === k ? ' aria-current="page"' : '');
  return `<a class="skip" href="#main">Перейти до вмісту</a>
<div class="topbar"><div class="container topbar__in">
<p class="topbar__note"><i class="dot"></i><span>Оплачено до 12:00 — <b>відправимо сьогодні</b><span class="long"> · Мінімальне замовлення — ${SITE.minOrder} грн</span></span><a href="${R}pages/delivery/#holiday" data-holiday>Графік на свята</a></p>
<nav class="topbar__links" aria-label="Інформація"><a href="${R}pages/delivery/">Доставка та оплата</a><a href="${R}pages/refunds/">Обмін і повернення</a><a href="${R}pages/contacts/">Шоуруми</a><a href="${R}pages/franchising/">Франчайзинг</a></nav>
</div></div>
<header class="header" data-header>
<div class="container header__main">
<button class="icon-btn m-only" type="button" data-drawer-open="menu" aria-label="Відкрити меню">${I.menu}</button>
<a class="logo" href="${R}" aria-label="BOXY — на головну"><img src="${R}assets/img/logo.webp" alt="BOXY" width="215" height="180"></a>
<button class="catalog-btn" type="button" data-mega-toggle aria-expanded="false" aria-controls="mega"><span class="burger"><i></i><i></i><i></i></span>Каталог</button>
<form class="search" action="${R}search/" role="search" data-search>
<div class="search__field">${I.search}<input type="search" name="q" placeholder="Пошук: коробка 200*200, тішью, стрічка…" aria-label="Пошук товарів" autocomplete="off"><button type="submit">Знайти</button></div>
<div class="search__drop" hidden></div>
</form>
<div class="header__contact"><a class="header__phone" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a><button class="header__cb" type="button" data-modal-open="callback">Передзвоніть мені</button></div>
<div class="header__actions">
<a class="icon-btn m-only" href="${R}search/" aria-label="Пошук">${I.search}</a>
<a class="icon-btn m-only" href="${tel(SITE.phoneMain)}" aria-label="Зателефонувати">${I.phone}</a>
<button class="cart-btn" type="button" data-drawer-open="cart" aria-label="Кошик"><span class="cart-btn__ico">${I.bag}<b class="cart-count" data-cart-count>0</b></span><span class="cart-btn__sum"><small>Кошик</small><span data-cart-sum>0 грн</span></span></button>
</div>
</div>
<nav class="subnav" aria-label="Основна навігація"><div class="container subnav__in">
<ul>
<li><a class="is-season" href="${R}categories/new-year/"${cur('new-year')}>New Year 2027</a></li>
<li><a href="${R}categories/boxes/"${cur('boxes')}>Коробки</a></li>
<li><a href="${R}categories/packages/"${cur('packages')}>Пакети</a></li>
<li><a href="${R}categories/cardboard/"${cur('cardboard')}>Для кондитерів</a></li>
<li><a href="${R}categories/strichki-5/"${cur('strichki-5')}>Стрічки</a></li>
<li><a href="${R}categories/napovnyuvach-tishyu/"${cur('napovnyuvach-tishyu')}>Тішью</a></li>
<li><a class="is-sale" href="${R}sale/"${cur('sale')}>Розпродаж</a></li>
</ul>
<ul class="subnav__secondary">
<li><a href="${R}pages/wholesale/"${cur('wholesale')}>Гурт і знижки</a></li>
<li><a href="${R}pages/custom/"${cur('custom')}>Виготовлення на замовлення</a></li>
<li><a href="${R}pages/contacts/"${cur('contacts')}>Контакти</a></li>
</ul>
</div></nav>
<div class="mega" id="mega" data-mega><div class="container mega__in">
<div class="mega__groups">${megaGroups(R)}
<div class="mega__group"><h3>Вигідно</h3><ul>
<li><a href="${R}sale/"><span>Розпродаж<small>${goods(SALE.length)}</small></span></a></li>
<li><a href="${R}pages/wholesale/"><span>Гуртові ціни<small>знижки до −20%</small></span></a></li>
<li><a href="${R}catalog/"><span>Весь каталог<small>${goods(TOTAL)}</small></span></a></li>
</ul></div>
</div>
<a class="mega__promo" href="${R}categories/new-year/"><img src="${R}assets/img/lodyaniki-640.webp" alt="" loading="lazy" width="640" height="427"><div><span class="badge badge--sale">Сезон</span><h3 style="margin-top:10px">New Year 2027</h3><p>${goods(CAT['new-year'].items.length)} для новорічних подарунків</p></div></a>
</div></div>
</header>`;
}

function mobileMenu(R) {
  return `<div class="drawer drawer--left" id="drawer-menu" data-drawer="menu" aria-hidden="true">
<div class="drawer__scrim" data-drawer-close></div>
<div class="drawer__panel" role="dialog" aria-modal="true" aria-label="Меню">
<div class="drawer__head"><img src="${R}assets/img/logo.webp" alt="BOXY" width="60" height="50" style="height:40px;width:auto"><button class="icon-btn" type="button" data-drawer-close aria-label="Закрити меню">${I.close}</button></div>
<div class="drawer__body mnav">
<form action="${R}search/" role="search" style="margin-bottom:8px"><div class="search__field">${I.search}<input type="search" name="q" placeholder="Пошук товарів" aria-label="Пошук товарів"></div></form>
<div data-mnav-groups></div>
<ul class="mnav__links">
<li><a href="${R}catalog/">Увесь каталог ${I.arrow}</a></li>
<li><a href="${R}sale/" style="color:var(--red-600)">Розпродаж ${I.arrow}</a></li>
<li><a href="${R}pages/wholesale/">Гурт і знижки ${I.arrow}</a></li>
<li><a href="${R}pages/custom/">Виготовлення на замовлення ${I.arrow}</a></li>
<li><a href="${R}pages/delivery/">Доставка та оплата ${I.arrow}</a></li>
<li><a href="${R}pages/refunds/">Обмін і повернення ${I.arrow}</a></li>
<li><a href="${R}pages/contacts/">Контакти та шоуруми ${I.arrow}</a></li>
<li><a href="${R}pages/about/">Про BOXY ${I.arrow}</a></li>
<li><a href="${R}pages/franchising/">Франчайзинг ${I.arrow}</a></li>
</ul>
<div class="mnav__contact"><span class="muted">Адміністратор, індивідуальні замовлення</span><a class="tel" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a><button class="btn btn--block" type="button" data-modal-open="callback">Передзвоніть мені</button></div>
</div></div></div>`;
}

function cartDrawer(R) {
  return `<div class="drawer drawer--right" data-drawer="cart" aria-hidden="true">
<div class="drawer__scrim" data-drawer-close></div>
<div class="drawer__panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
<div class="drawer__head"><h2 id="cart-title">Кошик</h2><button class="icon-btn" type="button" data-drawer-close aria-label="Закрити кошик">${I.close}</button></div>
<div class="drawer__body" data-mini-cart></div>
<div class="drawer__foot" data-mini-foot hidden>
<div class="summary__row total" style="margin:0;border:0;padding:0 0 12px"><span>Разом</span><b data-cart-sum>0 грн</b></div>
<div class="minbar" data-minbar style="margin:0 0 12px"></div>
<a class="btn btn--block btn--lg" href="${R}cart/">Оформити замовлення ${I.arrow}</a>
</div>
</div></div>`;
}

function modals(R) {
  return `<div class="modal" data-modal="callback" aria-hidden="true">
<div class="modal__scrim" data-modal-close></div>
<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="cb-title">
<button class="icon-btn modal__close" type="button" data-modal-close aria-label="Закрити">${I.close}</button>
<h2 id="cb-title">Передзвонимо вам</h2>
<p class="lead">Залиште номер — допоможемо підібрати упаковку, розрахуємо гурт чи індивідуальне замовлення.</p>
${leadForm(R, 'callback', { card: false, btn: 'Чекаю на дзвінок', fields: field('name', 'Ваше ім’я', { auto: 'name', ph: 'Олена' }) + field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' }), success: 'Дякуємо! Ми вам передзвонимо.', note: `Або телефонуйте: <a href="${tel(SITE.phoneMain)}"><b>${SITE.phoneMain}</b></a>` })}
</div></div>
<div class="modal" data-modal="quick" aria-hidden="true">
<div class="modal__scrim" data-modal-close></div>
<div class="modal__box" role="dialog" aria-modal="true" aria-labelledby="qk-title">
<button class="icon-btn modal__close" type="button" data-modal-close aria-label="Закрити">${I.close}</button>
<h2 id="qk-title">Купити в 1 клік</h2>
<p class="lead">Залиште телефон — менеджер уточнить кількість, доставку й оплату.</p>
<div class="modal__product" data-quick-product></div>
${leadForm(R, 'quick-order', { card: false, btn: 'Замовити', fields: '<input type="hidden" name="product"><input type="hidden" name="qty">' + field('name', 'Ваше ім’я', { auto: 'name' }) + field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' }), success: 'Замовлення прийнято!', successText: 'Менеджер зв’яжеться з вами, щоб підтвердити деталі.', note: '' })}
</div></div>
<div class="toast" role="status" aria-live="polite" data-toast>${I.checkCircle}<span data-toast-text>Додано в кошик</span><a href="${R}cart/">Оформити</a></div>`;
}

function footer(R) {
  return `<footer class="footer">
${rainbow('footer__rainbow')}
<div class="container">
<div class="footer__grid">
<div class="footer__brand"><a href="${R}" aria-label="BOXY — на головну"><img src="${R}assets/img/logo.webp" alt="BOXY" width="77" height="64" loading="lazy"></a>
<p>Привіт, я BOXY, і я дуже люблю ховати все у красиву упаковку. Магазин упаковки від виробника ЛуцькКартон.</p>
<div class="social">
<a href="${SITE.social.ig}" target="_blank" rel="noopener" aria-label="Instagram">${I.ig}</a>
<a href="${SITE.social.fb}" target="_blank" rel="noopener" aria-label="Facebook">${I.fb}</a>
<a href="${SITE.social.yt}" target="_blank" rel="noopener" aria-label="YouTube">${I.yt}</a>
<a href="${SITE.social.x}" target="_blank" rel="noopener" aria-label="X (Twitter)">${I.x}</a>
</div></div>
<nav aria-labelledby="f-cat"><h2 id="f-cat">Каталог</h2><ul>
<li><a href="${R}categories/new-year/">New Year 2027</a></li>
<li><a href="${R}categories/boxes/">Подарункові коробки</a></li>
<li><a href="${R}categories/tovar-tizhnya/">Гофроящики та поштові</a></li>
<li><a href="${R}categories/packages/">Пакети</a></li>
<li><a href="${R}categories/cardboard/">Для кондитерів</a></li>
<li><a href="${R}categories/strichki-5/">Стрічки та шпагати</a></li>
<li><a href="${R}sale/">Розпродаж</a></li>
<li><a href="${R}catalog/"><b>Усі категорії →</b></a></li>
</ul></nav>
<nav aria-labelledby="f-info"><h2 id="f-info">Покупцям</h2><ul>
<li><a href="${R}pages/delivery/">Доставка та оплата</a></li>
<li><a href="${R}pages/wholesale/">Гурт і знижки</a></li>
<li><a href="${R}pages/custom/">Виготовлення на замовлення</a></li>
<li><a href="${R}pages/refunds/">Обмін та повернення</a></li>
<li><a href="${R}pages/about/">Про компанію</a></li>
<li><a href="${R}pages/franchising/">Франчайзинг</a></li>
<li><a href="${R}pages/contacts/">Контакти та зворотний зв’язок</a></li>
<li><a href="${R}pages/privacy-policy/">Політика конфіденційності</a></li>
</ul></nav>
<div class="footer__contact"><h2>Зв’яжіться з нами</h2>
<small>Адміністратор, індивідуальні замовлення</small><a class="footer__tel" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a>
<small>Телефон для довідок</small><a class="footer__tel" href="${tel(SITE.phoneInfo)}">${SITE.phoneInfo}</a>
<small>Пропозиції щодо співпраці</small><a href="mailto:${SITE.emailMain}">${SITE.emailMain}</a>
<small>Шоуруми</small><a href="${R}pages/contacts/">Луцьк · Львів · Чернівці</a>
</div>
</div>
<div class="footer__bottom"><span>© ${new Date().getFullYear()} BOXY · ЛуцькКартон. Магазин упаковки.</span><span>Ціни вказано в гривнях за одиницю товару.</span></div>
</div></footer>`;
}

function tabbar(R, active) {
  const cur = (k) => (active === k ? ' aria-current="page"' : '');
  return `<nav class="tabbar" aria-label="Швидка навігація">
<a href="${R}"${cur('home')}>${I.home}Головна</a>
<a href="${R}catalog/"${cur('catalog')}>${I.grid}Каталог</a>
<a href="${R}search/"${cur('search')}>${I.search}Пошук</a>
<button type="button" data-drawer-open="cart">${I.bag}<b class="cart-count" data-cart-count>0</b>Кошик</button>
<button type="button" class="tabbar__cta" data-modal-open="callback">${I.phone}Дзвінок</button>
</nav>`;
}

function layout({ path: p, title, desc, body, active = '', ld = [], og, extraHead = '', bodyClass = '', file, noSitemap }) {
  const depth = p ? p.split('/').filter(Boolean).length : 0;
  const R = depth ? '../'.repeat(depth) : './';
  setIconRoot(R);
  const canonical = `${SITE.url}/${p}`;
  const fullTitle = title.includes('BOXY') ? title : `${title} — BOXY`;
  const html = `<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
${file === '404.html' ? extraHead : ''}<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(desc)}">
${PROD ? '' : '<meta name="robots" content="noindex,nofollow">\n'}<link rel="canonical" href="${canonical}">
<meta property="og:type" content="website"><meta property="og:site_name" content="BOXY">
<meta property="og:title" content="${esc(fullTitle)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canonical}"><meta property="og:image" content="${og || SITE.url + '/static/images/logo_color.png'}"><meta property="og:locale" content="uk_UA">
<meta name="theme-color" content="#fbf8f3">
<link rel="icon" type="image/png" sizes="32x32" href="${R}assets/img/favicon-32.png">
<link rel="apple-touch-icon" href="${R}assets/img/apple-touch-icon.png">
<link rel="preload" href="${R}assets/fonts/unbounded-cyr.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="${R}assets/fonts/onest-cyr.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="${IMG_HOST}" crossorigin>
<link rel="stylesheet" href="${R}assets/css/main.css?v=${VER}">
${file === '404.html' ? '' : extraHead}${ld.map((o) => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('')}
</head>
<body${bodyClass ? ` class="${bodyClass}"` : ''} data-root="${R}">
${header(R, active)}
<main id="main">
${typeof body === 'function' ? body(R) : body}
</main>
${footer(R)}
${tabbar(R, active)}
${mobileMenu(R)}
${cartDrawer(R)}
${modals(R)}
<script src="${R}assets/js/config.js?v=${VER}"></script>
<script src="${R}assets/js/main.js?v=${VER}" defer></script>
</body>
</html>`;
  write(file || path.join(p, 'index.html'), html);
  if (!noSitemap) SITEMAP.push(p);
}
const SITEMAP = [];

// shared sections ------------------------------------------------------------
const FAQ = (R) => [
  ['Яка мінімальна сума замовлення?', `<p>Мінімальна сума замовлення на сайті — <b>${SITE.minOrder} грн</b>.</p>`],
  ['Коли ви відправите моє замовлення?', `<p>Замовлення, оплачені <b>до 12:00</b>, відправляємо в день оплати. Оплачені після 12:00 — наступного дня, за винятком вихідних. Посилки відправляємо з понеділка по п’ятницю.</p><p>Габаритні замовлення або ті, що потребують додаткового комплектування, — протягом двох робочих днів з моменту оплати. У передсвятковий період терміни можуть становити 1–3 робочі дні.</p>`],
  ['Як працюють гуртові знижки?', `<p>Знижка нараховується автоматично на кількість одного найменування: <b>−5%</b> від 50 шт, <b>−10%</b> від 100 шт, <b>−15%</b> від 1000 шт, <b>−20%</b> від 5000 шт. Також діє дисконтна програма від 3% до 15%.</p><p>Персональна та кількісна знижки не сумуються — діє більша. На товари з розпродажу додаткова знижка не поширюється. <a class="link" href="${R}pages/wholesale/">Детальніше про гурт</a></p>`],
  ['У якому вигляді приходять коробки?', `<p>Коробки продаються та надсилаються <b>в розібраному вигляді</b> — так вони займають менше місця й краще переносять доставку. Як скласти коробку, показуємо на нашому <a class="link" href="${SITE.social.yt}" target="_blank" rel="noopener">YouTube-каналі</a>.</p>`],
  ['Чи можна забрати замовлення самостійно?', `<p>Так, самовивіз доступний у <b>Луцьку, Львові та Чернівцях</b>. Замовлення комплектується протягом 24 годин після оплати — щойно воно буде готове, ви отримаєте сповіщення на e-mail.</p>`],
  ['Як оплатити замовлення?', `<p>Спосіб оплати обираєте під час оформлення. При онлайн-оплаті стягується комісія платіжної системи — ${String(SITE.onlineFee).replace('.', ',')}% від суми. Якщо оплата не пройшла, дочекайтеся — ми надішлемо реквізити для оплати.</p>`],
  ['Чи можна повернути або обміняти товар?', `<p>Так, протягом <b>14 календарних днів</b>, якщо товар не був у використанні, збережено оригінальний вигляд і є документ, що підтверджує покупку. Товари, виготовлені за індивідуальними параметрами, поверненню не підлягають. <a class="link" href="${R}pages/refunds/">Умови повернення</a></p>`],
  ['Чи виготовляєте упаковку на замовлення?', `<p>Так. Приймаємо запити на індивідуальне виготовлення за вашими параметрами — розмір, конструкція, щільність, марка картону. Запити опрацьовуємо з понеділка по п’ятницю. <a class="link" href="${R}pages/custom/">Залишити запит</a></p>`],
];
const faqBlock = (R, items = FAQ(R)) => `<div class="faq__list">${items.map(([q, a], i) => `<details class="qa"${i === 0 ? ' open' : ''}><summary>${q}<i aria-hidden="true"></i></summary><div class="qa__a">${a}</div></details>`).join('')}</div>`;
const faqLd = (items) => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: items.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) });

const roomsBlock = (R) => `<div class="rooms">${ROOMS.map((r, i) => `<article class="room rv rv-d${i}">
<div class="room__city"><h3>${r.city}</h3><span class="room__tag">${r.tag}</span></div>
<dl>
<div><dt>Адреса</dt><dd>${r.addr}</dd></div>
<div><dt>Графік</dt><dd>${r.hours.map(([d, h]) => `${d}: ${h}`).join('<br>')}</dd></div>
<div><dt>Телефон</dt><dd><a href="${tel(r.phone)}">${r.phone}</a></dd></div>
<div><dt>E-mail</dt><dd><a href="mailto:${r.email}">${r.email}</a></dd></div>
${r.extra ? `<div><dt>Склад</dt><dd>${r.extra.replace('Склад: ', '')}</dd></div>` : ''}
</dl>
<div class="room__actions"><a class="btn btn--sm btn--ghost" href="${mapUrl(r)}" target="_blank" rel="noopener">${I.pin} Маршрут</a><a class="btn btn--sm" href="${tel(r.phone)}">${I.phone} Подзвонити</a></div>
</article>`).join('')}</div>`;

const holidayBlock = () => `<section class="season-note" id="holiday" data-until="${HOLIDAY.until}" aria-labelledby="hol-t">
<div class="season-note__ico">${I.calendar}</div>
<div><h3 id="hol-t">${HOLIDAY.title}</h3>
<p>Шоуруми: ${HOLIDAY.rooms.map(([d, h]) => `<b>${d}</b> — ${h}`).join(' · ')}.<br>Онлайн-замовлення: ${HOLIDAY.online.map(([d, h]) => `<b>${d}</b> — ${h}`).join(' · ')}.</p></div>
</section>`;

const leadBox = (R, { title = 'Не знаєте, що обрати? Підкажемо.', text = 'Розкажіть, що потрібно запакувати і скільки — підберемо упаковку з каталогу, розрахуємо гуртову ціну або індивідуальне виготовлення.', type = 'consult' } = {}) => `<section class="section--tight"><div class="container"><div class="lead-box rv">
${rainbow('lead-box__arc')}
<div>
<span class="eyebrow" style="color:var(--yellow)">Консультація</span>
<h2 class="h2" style="margin-top:14px">${title}</h2>
<p class="lead" style="margin-top:16px">${text}</p>
<div class="lead-box__contacts">
<a href="${tel(SITE.phoneMain)}"><small>Адміністратор</small>${SITE.phoneMain}</a>
<a href="${tel(SITE.phoneInfo)}"><small>Довідки</small>${SITE.phoneInfo}</a>
</div>
</div>
${leadForm(R, type, { btn: 'Отримати консультацію', fields: `<div class="form__row">${field('name', 'Ім’я', { auto: 'name', ph: 'Як до вас звертатись' })}${field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' })}</div><label class="field"><span>Що потрібно запакувати?</span><textarea class="textarea" name="message" rows="3" placeholder="Напр.: 300 коробок для печива, приблизно 200×200 мм"></textarea></label>` })}
</div></div></section>`;

// ===========================================================================
// PAGES
// ===========================================================================

// ---------- HOME ----------
function home() {
  const ny = CAT['new-year'];
  const heroProds = ['korobka-300-300-80-mm-novorichna-kovzanka', 'korobka-300-300-80-mm-novorichna-taksa'].map((s) => P[s]).filter(Boolean);
  const bento = [
    ['boxes', 'violet'], ['packages', 'yellow'], ['cardboard', 'red'], ['strichki-5', 'cream'],
  ];
  const bento2 = [['tovar-tizhnya', 'cream', 'wide'], ['napovnyuvach-tishyu', 'violet'], ['korobki-premium', 'yellow']];
  const restCats = CATS.filter((c) => !['new-year', ...bento.map((b) => b[0]), ...bento2.map((b) => b[0])].includes(c.slug));
  const catTile = (slug, tint, size = '') => {
    const c = CAT[slug];
    return `<a class="cat cat--tint-${tint}${size ? ' cat--' + size : ''} rv" href="./categories/${slug}/">
<div><h3 class="cat__title">${esc(c.name)}</h3><p class="cat__meta">${goods(c.items.length)} · від ${fmt(c.min)} грн</p></div>
<span class="cat__go">${I.arrow}</span>
${c.cover ? `<img class="cat__img" src="${IMG_HOST + c.cover}" alt="" width="600" height="600" loading="lazy" decoding="async">` : ''}
</a>`;
  };
  const nyItems = ny.items.slice(0, 12).map((s) => P[s]);
  const newItems = CATS.filter((c) => c.slug !== 'new-year').flatMap((c) => c.items.slice(0, 40)).map((s) => P[s]).filter((p) => p.new && !p.crumbs?.some(([s]) => s === 'new-year'));
  const uniq = (arr) => [...new Map(arr.map((p) => [p.slug, p])).values()];
  const newSel = uniq(newItems).slice(0, 12);
  const saleSel = SALE.map((s) => P[s]).slice(0, 12);
  const rail = (id, items, hidden) => `<div class="rail" id="${id}" role="tabpanel"${hidden ? ' hidden' : ''}><div class="rail__track" data-rail>${items.map((p) => card(p, './')).join('')}</div></div>`;

  const ld = [
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'BOXY', alternateName: 'ЛуцькКартон', url: SITE.url, logo: SITE.url + '/static/images/logo_color.png', email: SITE.emailMain, telephone: SITE.phoneMain, sameAs: Object.values(SITE.social) },
    ...ROOMS.map((r) => ({ '@context': 'https://schema.org', '@type': 'Store', name: `BOXY — шоурум у місті ${r.city}`, telephone: r.phone, email: r.email, address: { '@type': 'PostalAddress', streetAddress: r.addr, addressLocality: r.city, addressCountry: 'UA' } })),
    { '@context': 'https://schema.org', '@type': 'WebSite', url: SITE.url, potentialAction: { '@type': 'SearchAction', target: SITE.url + '/search/?q={q}', 'query-input': 'required name=q' } },
    faqLd(FAQ('./')),
  ];

  layout({
    path: '', active: 'home', ld,
    title: 'BOXY — магазин упаковки: подарункові коробки, пакети, стрічки, тішью',
    desc: `Подарункові коробки, гофроящики, пакети, стрічки, тішью та декор — ${TOTAL}+ товарів у роздріб і гуртом зі знижкою до 20%. Відправка в день оплати, шоуруми в Луцьку, Львові та Чернівцях.`,
    extraHead: '<link rel="preload" as="image" href="./assets/img/hero-960.webp" imagesrcset="./assets/img/hero-560.webp 560w, ./assets/img/hero-960.webp 960w" imagesizes="(max-width:1024px) 90vw, 560px">',
    body: (R) => `
<section class="hero">
<div class="container hero__grid">
<div>
<a class="hero__kicker" href="${R}categories/new-year/"><b>NEW</b> Новорічна колекція 2027 вже в каталозі ${I.arrow}</a>
<h1 class="h-display">Упаковка, у яку хочеться <span class="hl">сховати</span> все</h1>
<p class="lead">Подарункові коробки, гофроящики, пакети, стрічки, тішью й декор — ${TOTAL}+ товарів у роздріб і гуртом зі знижкою до 20%. Відправляємо по всій Україні в день оплати.</p>
<div class="hero__cta">
<a class="btn btn--lg" href="${R}catalog/">Обрати упаковку ${I.arrow}</a>
<a class="btn btn--lg btn--ghost" href="${R}pages/wholesale/">Гуртове замовлення</a>
</div>
<div class="hero__chips" aria-label="Популярні категорії">
${['boxes', 'tovar-tizhnya', 'packages', 'cardboard', 'napovnyuvach-tishyu', 'strichki-5'].map((s) => `<a class="chip" href="${R}categories/${s}/">${esc(CAT[s].name.replace('Подарункові коробки з гофрокартону', 'Коробки').replace('Гофроящики та поштові коробки', 'Поштові коробки').replace('Упаковка для кондитерів', 'Для кондитерів'))}</a>`).join('')}
</div>
</div>
<div class="hero__visual">
${rainbow('hero__arc', 22)}
<div class="hero__photo"><img src="${R}assets/img/hero-960.webp" srcset="${R}assets/img/hero-560.webp 560w, ${R}assets/img/hero-960.webp 960w" sizes="(max-width:1024px) 90vw, 560px" alt="Подарункова коробка BOXY з колекції «Льодяники» з червоною стрічкою" width="960" height="1001" fetchpriority="high"></div>
${heroProds[0] ? `<a class="hero__card hero__card--a" href="${R}products/${heroProds[0].slug}/"><img src="${thumb(heroProds[0])}" alt="" width="64" height="64"><span>Коробка «Ковзанка»<b>${fmt(heroProds[0].price)} грн</b></span></a>` : ''}
<div class="hero__card hero__card--b" aria-hidden="true"><span>Гуртом до</span><b>−20%</b><span>від 50 шт</span></div>
</div>
</div>
</section>

<div class="container"><div class="facts">
<div class="fact"><span class="fact__ico" style="background:var(--violet-50);color:var(--violet)">${I.box}</span><div><b>${TOTAL}+ товарів</b><span>коробки, пакети, декор і матеріали</span></div></div>
<div class="fact"><span class="fact__ico" style="background:var(--yellow-50);color:#9a8200">${I.percent}</span><div><b>до −20% гуртом</b><span>знижка від 50 шт одного товару</span></div></div>
<div class="fact"><span class="fact__ico" style="background:#eef7e3;color:#4f7a16">${I.truck}</span><div><b>Відправка в день оплати</b><span>якщо оплачено до 12:00 · Нова пошта, Укрпошта</span></div></div>
<div class="fact"><span class="fact__ico" style="background:var(--red-50);color:var(--red-600)">${I.shop}</span><div><b>3 шоуруми</b><span>Луцьк, Львів, Чернівці + самовивіз</span></div></div>
</div></div>

<section class="section" aria-labelledby="cats-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">Каталог</span><h2 class="h2" id="cats-t">Упаковка для будь-якого приводу</h2></div><a class="link" href="${R}catalog/">Усі ${CATS.length} категорій ${I.arrow}</a></div>
<div class="cats">
<a class="cat cat--xl rv" href="${R}categories/new-year/"><img class="cat__photo" src="${R}assets/img/ny-tile-1000.webp" srcset="${R}assets/img/ny-tile-600.webp 600w, ${R}assets/img/ny-tile-1000.webp 1000w" sizes="(max-width:1024px) 100vw, 640px" alt="" loading="lazy" width="1000" height="996">
<div><span class="badge badge--sale">Сезон</span><h3 class="cat__title" style="margin-top:14px">Новорічна колекція 2027</h3><p class="cat__meta">${goods(ny.items.length)} · ${ny.subs.length} колекцій · від ${fmt(ny.min)} грн</p></div>
<span class="cat__go">${I.arrow}</span></a>
${bento.map(([s, t]) => catTile(s, t)).join('')}
${bento2.map(([s, t, z]) => catTile(s, t, z)).join('')}
</div>
<div class="cats-more">${restCats.map((c) => `<a class="chip" href="${R}categories/${c.slug}/">${esc(c.name)} <small>${c.items.length}</small></a>`).join('')}<a class="chip" href="${R}sale/" style="color:var(--red-600);border-color:#f3c9c9">Розпродаж <small>${SALE.length}</small></a></div>
</div>
</section>

<section class="section section--cream season" aria-labelledby="ny-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">New Year 2027</span><h2 class="h2" id="ny-t">Свято вже в дорозі</h2><p class="lead">Новорічні колекції коробок, пакетів, листівок і декору — встигніть замовити до останнього дня відправок.</p></div><a class="btn" href="${R}categories/new-year/">Уся колекція ${I.arrow}</a></div>
<div class="coll">
${COLLECTIONS.slice(0, 5).map((c, i) => `<a class="coll__item${c.big ? ' coll__item--big' : ''} rv${i ? ' rv-d' + (i % 3) : ''}" href="${R}${c.href}"><img src="${R}assets/img/${c.img}-${c.big ? 1200 : 640}.webp" ${c.big ? `srcset="${R}assets/img/${c.img}-640.webp 640w, ${R}assets/img/${c.img}-1200.webp 1200w" sizes="(max-width:760px) 100vw, 640px" ` : ''}alt="${esc(c.title)}" loading="lazy" width="${c.big ? 1200 : 640}" height="${c.big ? 801 : 427}"><div class="coll__cap"><div><b>${c.title}</b><span>${c.sub}</span></div>${I.arrow}</div></a>`).join('')}
</div>
${holidayBlock()}
</div>
</section>

<section class="section" aria-labelledby="pop-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">Обирають зараз</span><h2 class="h2" id="pop-t">Новинки та вигідні пропозиції</h2></div>
<div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap"><div class="tabs" role="tablist" data-tabs>
<button role="tab" aria-selected="true" aria-controls="r-ny">Новорічне</button><button role="tab" aria-selected="false" aria-controls="r-new">Новинки</button><button role="tab" aria-selected="false" aria-controls="r-sale">Розпродаж</button>
</div><div class="rail__nav" data-rail-nav><button type="button" aria-label="Назад" data-dir="-1">${I.arrowL}</button><button type="button" aria-label="Вперед" data-dir="1">${I.arrow}</button></div></div></div>
${rail('r-ny', nyItems)}${rail('r-new', newSel, true)}${rail('r-sale', saleSel, true)}
</div>
</section>

<section class="section section--tight" aria-labelledby="seg-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">Для кого</span><h2 class="h2" id="seg-t">Підберемо упаковку під вашу справу</h2></div></div>
<div class="segs">
<article class="seg rv"><span class="seg__ico" style="background:var(--red-50);color:var(--red-600)">${I.cake}</span><h3>Кондитерам і кафе</h3><p>Коробки для тортів, кексів, бенто, бургерів і фрі, вкладки — ${goods(CAT.cardboard.items.length)}.</p><div class="seg__links"><a href="${R}categories/cardboard/">Для кондитерів</a><a href="${R}categories/napovnyuvach-tishyu/">Тішью</a></div></article>
<article class="seg rv rv-d1"><span class="seg__ico" style="background:#eef7e3;color:#4f7a16">${I.flower}</span><h3>Флористам</h3><p>Трапеції для квітів, коробки з хром-ерзацу, пакування для квітів і стрічки.</p><div class="seg__links"><a href="${R}categories/trapeciji-dlya-kvitiv/">Трапеції</a><a href="${R}categories/flowers-packages/">Хром-ерзац</a><a href="${R}categories/strichki-5/">Стрічки</a></div></article>
<article class="seg rv rv-d2"><span class="seg__ico" style="background:var(--violet-50);color:var(--violet)">${I.truck}</span><h3>Інтернет-магазинам</h3><p>Поштові коробки, гофроящики, картон, наповнювач і пакувальні матеріали для відправок.</p><div class="seg__links"><a href="${R}categories/tovar-tizhnya/">Поштові коробки</a><a href="${R}categories/packing-materials/">Матеріали</a></div></article>
<article class="seg rv rv-d3"><span class="seg__ico" style="background:var(--yellow-50);color:#9a8200">${I.gift}</span><h3>Для подарунків</h3><p>Святкові коробки, пакети, листівки, бірки, дерев’яні ящики й кошики зі шпону.</p><div class="seg__links"><a href="${R}categories/boxes/">Коробки</a><a href="${R}categories/packages/">Пакети</a><a href="${R}categories/listivki-birki/">Листівки</a></div></article>
</div>
</div>
</section>

${wholesaleSection(R)}

<section class="section" aria-labelledby="cu-t">
<div class="container">
<div class="custom rv">
<div class="custom__info">
<span class="eyebrow">Виготовлення на замовлення</span>
<h2 class="h2" id="cu-t" style="margin-top:14px">Потрібна коробка, якої немає в каталозі?</h2>
<p class="lead" style="margin-top:16px">BOXY — магазин виробника ЛуцькКартон. Виготовимо упаковку за вашими параметрами.</p>
<div class="params">
<div class="param"><i>${I.ruler}</i>Розмір</div><div class="param"><i>${I.box}</i>Конструкція</div><div class="param"><i>${I.layers}</i>Щільність</div><div class="param"><i>${I.tag}</i>Марка картону</div>
</div>
<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><a class="btn btn--lg" href="${R}pages/custom/">Залишити запит ${I.arrow}</a><a class="btn btn--lg btn--ghost" href="${tel(SITE.phoneMain)}">${I.phone} ${SITE.phoneMain}</a></div>
<p class="muted" style="margin-top:14px;font-size:14px">Запити на індивідуальне виготовлення опрацьовуємо з понеділка по п’ятницю.</p>
</div>
<div class="custom__blue">${dieline()}</div>
</div>
</div>
</section>

<section class="section section--cream" aria-labelledby="st-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">Як замовити</span><h2 class="h2" id="st-t">Від кошика до посилки — 4 кроки</h2></div><a class="link" href="${R}pages/delivery/">Доставка та оплата ${I.arrow}</a></div>
<ol class="steps">
<li class="step rv"><h3>Оберіть товари</h3><p>Додайте в кошик — гуртова знижка порахується автоматично від <b>50 шт</b>.</p></li>
<li class="step rv rv-d1"><h3>Оформіть замовлення</h3><p>Мінімальна сума — <b>${SITE.minOrder} грн</b>. Вкажіть доставку: Нова пошта, Укрпошта або самовивіз.</p></li>
<li class="step rv rv-d2"><h3>Оплатіть</h3><p>Онлайн (комісія ${String(SITE.onlineFee).replace('.', ',')}%) або за реквізитами, які ми надішлемо.</p></li>
<li class="step step--accent rv rv-d3"><h3>Отримайте посилку</h3><p>Оплачено до 12:00 — <b>відправимо сьогодні</b>. Самовивіз — через 24 години.</p></li>
</ol>
</div>
</section>

<section class="section" aria-labelledby="rm-t">
<div class="container">
<div class="section-head"><div class="section-head__text"><span class="eyebrow">Шоуруми</span><h2 class="h2" id="rm-t">Приходьте подивитися й помацати</h2><p class="lead">Упаковку краще обирати наживо — у наших шоурумах можна побачити матеріали, кольори та розміри.</p></div></div>
${roomsBlock(R)}
</div>
</section>

<section class="section section--cream" aria-labelledby="st2-t">
<div class="container story">
<div>
<span class="eyebrow">Привіт, я BOXY</span>
<h2 class="h2" id="st2-t" style="margin-top:14px">І я дуже люблю ховати все у&nbsp;<span class="hl--red">красиву упаковку</span></h2>
<p class="lead" style="margin-top:18px">А в ній — подарунки, іграшки, речі, одяг, їжа, книжки, картини, взуття… І з бантиками обов’язково. Або без, якщо ви не любите бантиків. А ще можна у красиві пакетики і дерев’яні коробочки.</p>
<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:28px"><a class="btn btn--ghost" href="${R}pages/about/">Про BOXY</a><a class="btn btn--red" href="${SITE.social.yt}" target="_blank" rel="noopener">${I.play} Як скласти коробку</a></div>
</div>
<figure class="poem rv" style="margin:0"><p>Їжака і дикобраза,<br>І слона і три алмази —<br>Запакуйте все й відразу.<br>Нестандартно і яскраво,<br>Так летить моя уява.<br>Лиш прийдіть сюди сміливо,<br>Й я придумаю вам диво.</p><small>— BOXY</small></figure>
</div>
</section>

<section class="section" aria-labelledby="faq-t">
<div class="container faq">
<div><span class="eyebrow">Питання та відповіді</span><h2 class="h2" id="faq-t" style="margin-top:14px">Коротко про головне</h2><p class="lead" style="margin-top:16px">Не знайшли відповідь? Зателефонуйте — допоможемо з вибором і розрахунком.</p><div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px"><button class="btn" type="button" data-modal-open="callback">Передзвоніть мені</button><a class="btn btn--ghost" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a></div></div>
${faqBlock(R)}
</div>
</section>

${leadBox(R)}
`,
  });
}

function wholesaleSection(R, full = false) {
  return `<section class="section section--ink" aria-labelledby="ws-t" id="wholesale">
<div class="container ws">
<div>
<span class="eyebrow">Гурт</span>
<h2 class="h2" id="ws-t" style="margin-top:14px">Чим більше берете — тим дешевше</h2>
<p class="lead" style="margin-top:16px">Знижка на кількість одного найменування нараховується автоматично — прямо в кошику.</p>
<div class="tiers" data-tiers>${TIERS.map(([q, d]) => `<div class="tier" data-q="${q}"><b>−${d}%</b><span>від ${q.toLocaleString('uk-UA')} шт</span></div>`).join('')}</div>
<ul class="ws__list">
<li>${I.checkCircle}<span>Дисконтна програма: від 3% (від 5 000 грн) до 15% (від 100 000 грн).</span></li>
<li>${I.checkCircle}<span>Персональна та кількісна знижки не сумуються — діє більша.</span></li>
<li>${I.checkCircle}<span>Великий обсяг? Телефонуйте адміністратору: <a href="${tel(SITE.phoneMain)}" style="color:#fff;font-weight:600">${SITE.phoneMain}</a></span></li>
</ul>
${full ? '' : `<a class="btn btn--yellow btn--lg" style="margin-top:32px" href="${R}pages/wholesale/">Гуртові умови ${I.arrow}</a>`}
</div>
<div class="calc" data-calc>
<h3>Калькулятор гуртової ціни</h3>
<p class="muted" style="margin-top:6px;font-size:15px">Вкажіть роздрібну ціну товару з каталогу та кількість.</p>
<div class="calc__row">
<label class="field"><span>Ціна за 1 шт, грн</span><input class="input" type="number" min="0.1" step="0.01" value="25" data-calc-price inputmode="decimal"></label>
<label class="field"><span>Кількість, шт</span><input class="input" type="number" min="1" step="1" value="100" data-calc-qty inputmode="numeric"></label>
</div>
<input type="range" min="1" max="6000" value="100" data-calc-range aria-label="Кількість" style="width:100%;margin-top:18px;accent-color:var(--violet)">
<div class="calc__out"><div><span>Ціна за шт</span><b data-calc-unit>22,5 грн</b></div><div><span>Сума</span><b data-calc-total>2 250 грн</b></div><div class="save" style="grid-column:1/-1"><span>Ваша економія</span><b data-calc-save>250 грн (−10%)</b></div></div>
<p class="calc__hint" data-calc-hint></p>
<button class="btn btn--block btn--lg" type="button" data-modal-open="callback" style="margin-top:16px">Отримати гуртову пропозицію</button>
</div>
</div>
</section>`;
}

// ---------- CATALOG INDEX ----------
function catalogIndex() {
  layout({
    path: 'catalog/', active: 'catalog',
    title: 'Каталог упаковки', desc: `Усі категорії BOXY: ${CATS.map((c) => lc(c.name)).slice(0, 8).join(', ')} та інше. ${TOTAL}+ товарів від ${fmt(MIN_PRICE)} грн.`,
    ld: [crumbsLd([['catalog/', 'Каталог']])],
    body: (R) => `${crumbs(R, [['catalog/', 'Каталог']])}
<section class="page-head container"><h1 class="h1">Каталог упаковки</h1><p class="lead">${goods(TOTAL)} у ${CATS.length} категоріях. Роздріб і гурт — зі знижкою до 20% від 50 шт.</p></section>
<div class="container" style="padding-bottom:80px">
${GROUPS.map((g) => `<section style="margin-bottom:48px" aria-labelledby="g-${esc(g.title)}"><h2 class="h3" id="g-${esc(g.title)}" style="margin-bottom:16px">${g.title}</h2>
<div class="cats">${g.cats.map((s) => CAT[s]).filter(Boolean).map((c, i) => `<a class="cat cat--tint-${['violet', 'yellow', 'red', 'cream'][i % 4]} rv" href="${R}categories/${c.slug}/"><div><h3 class="cat__title">${esc(c.name)}</h3><p class="cat__meta">${goods(c.items.length)} · від ${fmt(c.min)} грн</p></div><span class="cat__go">${I.arrow}</span>${c.cover ? `<img class="cat__img" src="${IMG_HOST + c.cover}" alt="" width="600" height="600" loading="lazy">` : ''}</a>`).join('')}</div></section>`).join('')}
<section aria-labelledby="g-sale"><h2 class="h3" id="g-sale" style="margin-bottom:16px">Вигідно</h2><div class="cats"><a class="cat cat--tint-red" href="${R}sale/"><div><h3 class="cat__title">Розпродаж</h3><p class="cat__meta">${goods(SALE.length)} зі знижкою</p></div><span class="cat__go">${I.arrow}</span></a><a class="cat cat--tint-yellow" href="${R}pages/wholesale/"><div><h3 class="cat__title">Гуртові ціни</h3><p class="cat__meta">до −20% від 50 шт</p></div><span class="cat__go">${I.arrow}</span></a><a class="cat cat--tint-violet cat--wide" href="${R}pages/custom/"><div><h3 class="cat__title">Виготовлення на замовлення</h3><p class="cat__meta">за вашими розмірами та параметрами</p></div><span class="cat__go">${I.arrow}</span></a></div></section>
</div>
${leadBox(R)}`,
  });
}

// ---------- CATEGORY / SUBCATEGORY / SALE ----------
const PAGE = 24;
function listingPage({ pathStr, active, title, h1, desc, lead, items, chips = '', crumbItems, seo = '' }) {
  const prods = items.map((s) => P[s]).filter(Boolean);
  const json = JSON.stringify(prods.map((p) => [p.id, p.slug, p.name, p.price, p.old || 0, short(p), p.unit, p.ws && !p.old ? 1 : 0, p.stock, p.new ? 1 : 0]));
  layout({
    path: pathStr, active, title, desc,
    ld: [crumbsLd(crumbItems), { '@context': 'https://schema.org', '@type': 'CollectionPage', name: h1, description: desc, url: `${SITE.url}/${pathStr}`, mainEntity: { '@type': 'ItemList', numberOfItems: prods.length, itemListElement: prods.slice(0, PAGE).map((p, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE.url}/products/${p.slug}/` })) } }],
    body: (R) => `${crumbs(R, crumbItems)}
<section class="page-head container">
<div class="page-head__row"><div><h1 class="h1">${esc(h1)}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</div>
<a class="btn btn--ghost btn--sm" href="${R}pages/wholesale/">${I.percent} Гуртом до −20%</a></div>
</section>
<div class="container" style="padding-bottom:72px" data-listing>
${chips ? `<nav class="subcats" aria-label="Підкатегорії">${chips}</nav>` : ''}
<div class="toolbar">
<div class="toolbar__l"><div class="search__field">${I.search}<input type="search" placeholder="Пошук у категорії" aria-label="Пошук у категорії" data-f-q></div></div>
<div class="toolbar__r">
<label class="toggle"><input type="checkbox" data-f-sale> Зі знижкою</label>
<label class="sr-only" for="sort">Сортування</label>
<select class="select" id="sort" data-f-sort><option value="">Спочатку популярні</option><option value="new">Спочатку новинки</option><option value="asc">Від дешевих</option><option value="desc">Від дорогих</option><option value="name">За назвою</option></select>
</div>
</div>
<p class="count-note" data-count aria-live="polite">${goods(prods.length)}</p>
<div class="products" data-grid style="margin-top:16px">
${prods.slice(0, PAGE).map((p, i) => (i === 7 ? ctaCard(R) : '') + card(p, R)).join('')}
</div>
<div class="empty" data-empty hidden><h3>Нічого не знайдено</h3><p class="muted">Спробуйте змінити запит або <button class="link" type="button" data-modal-open="callback">попросіть нас підібрати</button>.</p></div>
<div class="more-wrap" data-more-wrap ${prods.length > PAGE ? '' : 'hidden'}><p class="count-note" data-shown>Показано ${Math.min(PAGE, prods.length)} з ${prods.length}</p><div class="progress"><i data-bar style="width:${Math.min(100, (PAGE / Math.max(1, prods.length)) * 100)}%"></i></div><button class="btn btn--ghost" type="button" data-more>Показати ще</button></div>
<script type="application/json" data-products>${json.replace(/</g, '\\u003c')}</script>
${seo ? `<section class="cat-seo prose"><h2>${esc(h1)} у BOXY</h2><p>${seo}</p></section>` : ''}
</div>
${leadBox(R, { title: 'Потрібен великий обсяг або свій розмір?', text: 'Розрахуємо гуртову ціну на товари з каталогу або виготовлення упаковки за вашими параметрами.', type: 'wholesale' })}`,
  });
}
const seoText = (name, n, min) => `Купуйте ${lc(name)} в інтернет-магазині упаковки BOXY: ${goods(n)} від ${fmt(min)} грн. Роздрібні та гуртові ціни — знижка від 5% при покупці від 50 одиниць одного найменування і до 20% від 5000 шт. Відправляємо Новою поштою та Укрпоштою по всій Україні в день оплати (якщо оплачено до 12:00), самовивіз — у Луцьку, Львові та Чернівцях.`;

function categories() {
  for (const c of CATS) {
    const chips = [`<a class="chip" href="./" aria-current="page">Усі <small>${c.items.length}</small></a>`, ...c.subs.filter((s) => s.items.length).map((s) => `<a class="chip" href="./${s.slug}/">${esc(s.name)} <small>${s.items.length}</small></a>`)].join('');
    listingPage({
      pathStr: `categories/${c.slug}/`, active: c.slug, title: `${c.name} — купити від ${fmt(c.min)} грн`, h1: c.name,
      desc: `${c.name} в магазині упаковки BOXY: ${goods(c.items.length)} від ${fmt(c.min)} грн. Гуртові знижки до 20%, відправка в день оплати, шоуруми у Луцьку, Львові, Чернівцях.`,
      lead: `${goods(c.items.length)}${c.subs.length > 1 ? ` · ${c.subs.length} підкатегорій` : ''} · від ${fmt(c.min)} грн`,
      items: c.items, chips, crumbItems: [['catalog/', 'Каталог'], [`categories/${c.slug}/`, c.name]], seo: seoText(c.name, c.items.length, c.min),
    });
    for (const s of c.subs) {
      if (!s.items.length) continue;
      const chips2 = [`<a class="chip" href="../">Усі <small>${c.items.length}</small></a>`, ...c.subs.filter((x) => x.items.length).map((x) => `<a class="chip" href="../${x.slug}/"${x.slug === s.slug ? ' aria-current="page"' : ''}>${esc(x.name)} <small>${x.items.length}</small></a>`)].join('');
      const nm = `${s.name}`;
      listingPage({
        pathStr: `categories/${c.slug}/${s.slug}/`, active: c.slug, title: `${nm} — ${c.name}`, h1: nm,
        desc: `${nm} (${lc(c.name)}) — ${goods(s.items.length)} від ${fmt(s.min)} грн у магазині упаковки BOXY. Гуртові знижки до 20%.`,
        lead: `${c.name} · ${goods(s.items.length)} · від ${fmt(s.min)} грн`,
        items: s.items, chips: chips2, crumbItems: [['catalog/', 'Каталог'], [`categories/${c.slug}/`, c.name], [`categories/${c.slug}/${s.slug}/`, nm]],
      });
    }
  }
  listingPage({
    pathStr: 'sale/', active: 'sale', title: 'Розпродаж упаковки', h1: 'Розпродаж',
    desc: `Розпродаж упаковки BOXY: ${goods(SALE.length)} зі знижкою. Кількість обмежена.`,
    lead: `${goods(SALE.length)} зі зниженою ціною. Зверніть увагу: на товари з розпродажу додаткові знижки не поширюються.`,
    items: SALE, crumbItems: [['sale/', 'Розпродаж']],
  });
}

// ---------- PRODUCT ----------
function products() {
  for (const p of Object.values(P)) {
    const [cat, sub] = p.crumbs || [];
    const c = cat && CAT[cat[0]];
    const subObj = c && sub && c.subs.find((s) => s.slug === sub[0]);
    const crumbItems = [['catalog/', 'Каталог']];
    if (c) crumbItems.push([`categories/${c.slug}/`, c.name]);
    if (subObj) crumbItems.push([`categories/${c.slug}/${subObj.slug}/`, subObj.name]);
    crumbItems.push([`products/${p.slug}/`, p.name]);
    const pool = (subObj?.items || c?.items || []).filter((s) => s !== p.slug);
    const similar = pool.slice(0, 8).map((s) => P[s]).filter(Boolean);
    const size = (p.name.match(/(\d+(?:[.,]\d+)?(?:\s*[*х×xX/\\]\s*\d+(?:[.,]\d+)?)+)\s*(мм|см)?/) || [])[0];
    const isBox = /^(Коробка|Ящик|Шкатулка|Трапеція|Тубус)/i.test(p.name);
    const ws = p.ws && !p.old;
    const desc = (p.desc || '').split('\n').filter(Boolean);
    const metaDesc = `${p.name} — ${fmt(p.price)} грн/${p.unit}${ws ? ', гуртом від 50 шт дешевше до 20%' : ''}. ${desc[0] ? desc[0].slice(0, 110) + '. ' : ''}Купити в магазині упаковки BOXY з доставкою по Україні.`;
    const ld = [crumbsLd(crumbItems), {
      '@context': 'https://schema.org', '@type': 'Product', name: p.name, image: img(p), sku: String(p.id), description: (p.desc || p.name).slice(0, 500),
      brand: { '@type': 'Brand', name: p.maker || 'BOXY' },
      offers: { '@type': 'Offer', url: `${SITE.url}/products/${p.slug}/`, priceCurrency: 'UAH', price: p.price, availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock', seller: { '@type': 'Organization', name: 'BOXY' } },
    }];
    layout({
      path: `products/${p.slug}/`, active: c?.slug, title: `${p.name} — ${fmt(p.price)} грн`, desc: metaDesc, ld, og: img(p),
      body: (R) => `${crumbs(R, crumbItems)}
<div class="container">
<section class="pdp" data-pdp='${pdata(p)}'>
<div class="pdp__media" data-zoom>
${p.old || p.new ? `<div class="pcard__badges">${p.old ? `<span class="badge badge--sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : ''}${p.new ? '<span class="badge badge--new">Новинка</span>' : ''}</div>` : ''}
<img src="${img(p)}" alt="${esc(p.name)}" width="600" height="600" fetchpriority="high">
</div>
<div class="pdp__info">
<h1>${esc(p.name)}</h1>
<div class="pdp__meta"><span class="stock"><i class="dot"></i>В наявності${p.stock > 0 ? `: ${p.stock} ${p.unit}` : ''}</span><span>Виробник: <b>${esc(p.maker || 'BOXY')}</b></span><span>Код: <b>${p.id}</b></span></div>
<div class="buybox">
<div class="buybox__price"><span class="price__now${p.old ? '" style="color:var(--red-600)' : ''}" data-unit-price>${fmt(p.price)}<small>грн/${p.unit}</small></span>${p.old ? `<s>${fmt(p.old)} грн</s><span class="badge badge--sale">−${Math.round((1 - p.price / p.old) * 100)}%</span>` : ''}</div>
<p class="buybox__unitp" data-unit-note>${ws ? `Від 50 ${p.unit} — <b>${fmt(p.price * 0.95)} грн</b>, від 100 ${p.unit} — <b>${fmt(p.price * 0.9)} грн</b>` : p.old ? 'Ціна розпродажу — додаткові знижки не діють' : ''}</p>
<div class="buybox__row">
<div class="qty"><button type="button" data-qty="-1" aria-label="Менше">−</button><input type="number" min="1" max="99999" value="1" aria-label="Кількість" data-qty-input inputmode="numeric"><button type="button" data-qty="1" aria-label="Більше">+</button></div>
<button class="btn" type="button" data-add-pdp>${I.cartAdd} Додати в кошик</button>
</div>
<button class="btn btn--ghost buybox__quick" type="button" data-quick>Купити в 1 клік</button>
<div class="buybox__total"><span>Разом за <span data-tot-q>1</span> ${p.unit}</span><b data-total>${fmt(p.price)} грн</b></div>
${ws ? `<div class="nudge" data-nudge>${I.sparkle}<span>Додайте ще <b>49 ${p.unit}</b> — і ціна знизиться на 5%.</span></div>` : ''}
${ws ? `<div class="wtable"><h2>Гуртові ціни <small>економія до 20%</small></h2><table class="disc-table"><thead><tr><th>Кількість</th><th>Ціна за ${p.unit}</th></tr></thead><tbody>${TIERS.map(([q, d]) => `<tr data-tier="${q}"><td>від ${q.toLocaleString('uk-UA')} ${p.unit}</td><td>${fmt(p.price * (1 - d / 100))} грн · −${d}%</td></tr>`).join('')}</tbody></table></div>` : ''}
</div>
<div class="perks">
<div class="perk">${I.truck}<div><b>Відправка в день оплати</b><span>Якщо оплачено до 12:00 · Нова пошта, Укрпошта</span></div></div>
<div class="perk">${I.shop}<div><b>Самовивіз у Луцьку, Львові, Чернівцях</b><span>Комплектуємо протягом 24 годин після оплати</span></div></div>
${isBox ? `<div class="perk">${I.box}<div><b>Надсилаємо в розібраному вигляді</b><span>Як скласти — <a class="link" href="${SITE.social.yt}" target="_blank" rel="noopener">відео на YouTube</a></span></div></div>` : ''}
<div class="perk">${I.ret}<div><b>Обмін і повернення — 14 днів</b><span><a class="link" href="${R}pages/refunds/">Умови повернення</a></span></div></div>
</div>
</div>
</section>
<section class="pdp-desc">
<div><h2>Опис</h2><div class="prose">${desc.length ? desc.map((l) => `<p>${esc(l)}</p>`).join('') : `<p>${esc(p.name)}.</p>`}</div></div>
<div><h2>Характеристики</h2><table class="spec"><tbody>
${size ? `<tr><th>Розмір</th><td>${esc(size.replace(/\*/g, '×'))}</td></tr>` : ''}
${c ? `<tr><th>Категорія</th><td><a class="link" href="${R}categories/${c.slug}/">${esc(c.name)}</a></td></tr>` : ''}
${subObj ? `<tr><th>Колекція / тип</th><td><a class="link" href="${R}categories/${c.slug}/${subObj.slug}/">${esc(subObj.name)}</a></td></tr>` : ''}
<tr><th>Одиниця</th><td>${p.unit}</td></tr>
<tr><th>Виробник</th><td>${esc(p.maker || 'BOXY')}</td></tr>
<tr><th>Гуртова знижка</th><td>${ws ? 'так, від 50 шт' : 'ні'}</td></tr>
</tbody></table></div>
</section>
</div>
${similar.length ? `<section class="section section--cream" aria-labelledby="sim-t"><div class="container">
<div class="section-head"><div class="section-head__text"><h2 class="h2" id="sim-t">Схожі товари</h2></div><div class="rail__nav" data-rail-nav><button type="button" aria-label="Назад" data-dir="-1">${I.arrowL}</button><button type="button" aria-label="Вперед" data-dir="1">${I.arrow}</button></div></div>
<div class="rail"><div class="rail__track" data-rail>${similar.map((x) => card(x, R)).join('')}</div></div>
</div></section>` : ''}
${leadBox(R, { title: 'Потрібна велика партія або свій розмір?', text: 'Розрахуємо гуртову ціну або виготовлення упаковки за вашими параметрами — розмір, конструкція, щільність, марка картону.', type: 'wholesale' })}
<div class="buybar" data-buybar><div class="price"><span class="price__now">${fmt(p.price)}<small>грн</small></span></div><button class="btn" type="button" data-add-pdp>${I.cartAdd} У кошик</button></div>`,
    });
  }
}

// ---------- CART ----------
function cart() {
  layout({
    path: 'cart/', active: 'cart', title: 'Кошик і оформлення замовлення', desc: 'Оформлення замовлення в магазині упаковки BOXY.',
    body: (R) => `${crumbs(R, [['cart/', 'Кошик']])}
<section class="page-head container"><h1 class="h1">Оформлення замовлення</h1></section>
<div class="container" data-cart-page>
<div class="cart-layout">
<div class="stack" style="--s:24px">
<div class="cart-list" data-cart-lines></div>
<form class="form form--card" data-lead="order" novalidate data-checkout data-success="Дякуємо! Замовлення прийнято." data-success-text="Менеджер підтвердить наявність, суму доставки та надішле реквізити для оплати.">
<h2 class="h3">1. Контактні дані</h2>
<div class="form__row">${field('name', 'Ім’я та прізвище', { req: true, auto: 'name' })}${field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' })}</div>
${field('email', 'E-mail', { type: 'email', auto: 'email', ph: 'для сповіщень про замовлення' })}
<h2 class="h3" style="margin-top:12px">2. Доставка</h2>
<div class="radio-cards">
<label class="radio-card"><input type="radio" name="delivery" value="Нова пошта" checked><span><b>Нова пошта</b><small>Вартість — за тарифами перевізника. Відправки пн–пт.</small></span></label>
<label class="radio-card"><input type="radio" name="delivery" value="Укрпошта"><span><b>Укрпошта</b><small>За винятком деяких областей. Вартість — за тарифами перевізника.</small></span></label>
<label class="radio-card"><input type="radio" name="delivery" value="Самовивіз"><span><b>Самовивіз — безкоштовно</b><small>Луцьк, Львів або Чернівці. Комплектуємо протягом 24 год після оплати.</small></span></label>
</div>
<div class="form__row" data-np>${field('city', 'Місто', { auto: 'address-level2', ph: 'Напр.: Київ' })}${field('branch', 'Відділення / адреса', { ph: '№ відділення або поштомату' })}</div>
<label class="field" data-pickup hidden><span>Шоурум для самовивозу</span><select class="select" name="pickup">${ROOMS.map((r) => `<option>${r.city}, ${r.addr}</option>`).join('')}</select></label>
<h2 class="h3" style="margin-top:12px">3. Оплата</h2>
<div class="radio-cards">
<label class="radio-card"><input type="radio" name="payment" value="Онлайн-оплата карткою" checked><span><b>Онлайн-оплата карткою</b><small>Комісія платіжної системи — ${String(SITE.onlineFee).replace('.', ',')}% від суми замовлення.</small></span></label>
<label class="radio-card"><input type="radio" name="payment" value="За реквізитами"><span><b>Оплата за реквізитами</b><small>Для фізичних осіб, ФОП і ТОВ — надішлемо реквізити.</small></span></label>
</div>
<label class="field"><span>Коментар до замовлення</span><textarea class="textarea" name="message" rows="3" placeholder="Побажання щодо комплектації, зручний час для дзвінка…"></textarea></label>
${consent(R)}
<button class="btn btn--lg btn--block" type="submit" data-checkout-btn>Підтвердити замовлення ${I.arrow}</button>
<p class="form__note">Менеджер підтвердить наявність і суму доставки. Замовлення, оплачені до 12:00, відправляємо в день оплати.</p>
</form>
</div>
<aside class="summary">
<div class="summary__box">
<h2 class="h3" style="margin-bottom:12px">Ваше замовлення</h2>
<div data-summary></div>
<div class="minbar" data-minbar></div>
</div>
<div class="perks" style="margin:0">
<div class="perk">${I.percent}<div><b>Гуртова знижка — автоматично</b><span>−5% від 50 шт · −10% від 100 шт · −15% від 1000 шт · −20% від 5000 шт одного товару</span></div></div>
<div class="perk">${I.phone}<div><b>Допомога з замовленням</b><span><a class="link" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a></span></div></div>
</div>
</aside>
</div>
</div>`,
  });
}

// ---------- SEARCH ----------
function search() {
  layout({
    path: 'search/', active: 'search', title: 'Пошук товарів', desc: 'Пошук по каталогу упаковки BOXY.',
    body: (R) => `${crumbs(R, [['search/', 'Пошук']])}
<section class="page-head container"><h1 class="h1" data-search-title>Пошук по каталогу</h1>
<form class="search" action="./" role="search" style="max-width:720px;margin-top:20px" data-search-page><div class="search__field" style="height:56px">${I.search}<input type="search" name="q" placeholder="Що шукаєте? Напр.: коробка 200*200, крафт, тішью" aria-label="Пошук товарів" autofocus><button type="submit">Знайти</button></div></form>
<div class="hero__chips" style="margin-top:16px">${['коробка крафт', 'тішью', 'стрічка', 'пакет', 'торт', 'з вікном', 'наповнювач', 'сертифікат'].map((q) => `<a class="chip" href="./?q=${encodeURIComponent(q)}">${q}</a>`).join('')}</div>
</section>
<div class="container" style="padding-bottom:80px">
<p class="count-note" data-count aria-live="polite"></p>
<div class="products" data-search-grid style="margin-top:16px"></div>
<div class="empty" data-empty hidden><h3>Нічого не знайшли</h3><p class="muted" style="margin-bottom:16px">Спробуйте інше слово або розмір (наприклад, «200*200»). Або залиште заявку — підберемо вручну.</p><button class="btn" type="button" data-modal-open="callback">Допоможіть підібрати</button></div>
<div class="more-wrap" data-more-wrap hidden><button class="btn btn--ghost" type="button" data-more>Показати ще</button></div>
</div>`,
  });
}

// ---------- CONTENT PAGES ----------
const INFO_NAV = [['pages/delivery/', 'Доставка та оплата'], ['pages/wholesale/', 'Гурт і знижки'], ['pages/custom/', 'Виготовлення на замовлення'], ['pages/refunds/', 'Обмін та повернення'], ['pages/about/', 'Про компанію'], ['pages/contacts/', 'Контакти'], ['pages/franchising/', 'Франчайзинг'], ['pages/privacy-policy/', 'Політика конфіденційності']];
function infoPage({ slug, title, h1, desc, lead = '', content, wide = false, after = '' }) {
  const p = `pages/${slug}/`;
  layout({
    path: p, active: slug, title, desc, ld: [crumbsLd([[p, h1]])],
    body: (R) => `${crumbs(R, [[p, h1]])}
<section class="page-head container"><h1 class="h1">${h1}</h1>${lead ? `<p class="lead">${lead}</p>` : ''}</section>
<div class="container ${wide ? '' : 'layout-aside'}" ${wide ? 'style="padding-bottom:80px"' : ''}>
${wide ? '' : `<nav class="aside-nav" aria-label="Інформація для покупців">${INFO_NAV.map(([h, t]) => `<a href="${R}${h}"${h === p ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`}
<div>${typeof content === 'function' ? content(R) : content}</div>
</div>
${after ? (typeof after === 'function' ? after(R) : after) : ''}`,
  });
}

function pages() {
  infoPage({
    slug: 'delivery', title: 'Доставка та оплата', h1: 'Доставка та оплата',
    desc: `Відправка в день оплати (до 12:00), Нова пошта та Укрпошта, самовивіз у Луцьку, Львові, Чернівцях. Мінімальне замовлення — ${SITE.minOrder} грн. Гуртові знижки до 20%.`,
    lead: 'Відправляємо по всій Україні Новою поштою та Укрпоштою. Самовивіз — у трьох шоурумах.',
    content: (R) => `<div class="info-grid">
<div class="info-card info-card--wide info-card--violet" id="holiday" data-until="${HOLIDAY.until}"><h2>${I.calendar}${HOLIDAY.title}</h2>
<p>Шоуруми</p><div class="holiday">${HOLIDAY.rooms.map(([d, h]) => `<div><b>${d}</b><span>${h}</span></div>`).join('')}</div>
<p style="margin-top:16px">Онлайн-замовлення</p><div class="holiday">${HOLIDAY.online.map(([d, h]) => `<div><b>${d}</b><span>${h}</span></div>`).join('')}</div></div>
<div class="info-card info-card--wide"><h2>${I.clock}Терміни відправки</h2>
<div class="kpi-row"><div class="kpi"><b>до 12:00</b><span>оплачено — відправляємо в день оплати</span></div><div class="kpi"><b>після 12:00</b><span>відправка наступного дня (крім вихідних)</span></div><div class="kpi"><b>Пн–Пт</b><span>дні відправки посилок</span></div></div>
<ul style="margin-top:16px"><li>Габаритні замовлення або ті, що потребують додаткового комплектування, відправляються протягом двох робочих днів з моменту оплати.</li><li>У передсвятковий період терміни відправок можуть коливатися від 1 до 3 робочих днів з моменту здійснення платежу.</li></ul></div>
<div class="info-card"><h2>${I.truck}Доставка</h2><ul><li>Нова пошта та Укрпошта (за винятком деяких областей).</li><li>Вартість доставки встановлює поштова служба згідно з актуальними тарифами.</li><li><b>Коробки продаються та надсилаються в розібраному вигляді.</b></li><li>Ми пакуємо замовлення так, щоб максимально захистити товар під час транспортування. Відповідальність за перевезення несе компанія-перевізник — радимо ретельно оглядати посилку при отриманні.</li></ul></div>
<div class="info-card"><h2>${I.shop}Самовивіз</h2><ul><li>Доступний у Луцьку, Львові та Чернівцях.</li><li>Замовлення комплектується протягом 24 годин після отримання оплати.</li><li>Щойно замовлення буде зібране — на e-mail надійде сповіщення.</li></ul><a class="link" href="${R}pages/contacts/" style="margin-top:14px">Адреси шоурумів ${I.arrow}</a></div>
<div class="info-card"><h2>${I.card}Оплата</h2><ul><li>Спосіб оплати обирається під час оформлення замовлення.</li><li>При онлайн-оплаті покупець сплачує ${String(SITE.onlineFee).replace('.', ',')}% від суми замовлення за проведення платежу.</li><li>Якщо оплата не пройшла — дочекайтеся, поки вам надішлють реквізити для оплати.</li></ul></div>
<div class="info-card info-card--accent"><h2>${I.info}Важливо</h2><ul><li>Мінімальна сума замовлення на сайті — <b>${SITE.minOrder} грн</b>.</li><li>Запити на індивідуальне виготовлення пакування опрацьовуються з понеділка по п’ятницю. Субота та неділя запити не опрацьовуються.</li></ul></div>
<div class="info-card info-card--wide"><h2>${I.percent}Система знижок</h2>
<div class="info-grid" style="gap:24px"><div><p style="margin-bottom:10px"><b>Постійні знижки на кількість одного найменування</b></p><table class="disc-table"><thead><tr><th>Кількість</th><th>Знижка</th></tr></thead><tbody>${TIERS.map(([q, d]) => `<tr><td>від ${q.toLocaleString('uk-UA')} од.</td><td>−${d}%</td></tr>`).join('')}</tbody></table></div>
<div><p style="margin-bottom:10px"><b>Дисконтна програма</b></p><table class="disc-table"><thead><tr><th>Сума</th><th>Знижка</th></tr></thead><tbody>${PROGRAM.map(([s, d]) => `<tr><td>${s}</td><td>${d}%</td></tr>`).join('')}</tbody></table></div></div>
<p style="margin-top:16px" class="muted">Зверніть увагу! На товари, які входять у розпродаж, додаткова знижка не поширюється. Персональна та кількісна знижки не сумуються — діє більша.</p></div>
</div>`,
  });

  infoPage({
    slug: 'wholesale', title: 'Гуртові ціни та знижки на упаковку', h1: 'Гурт і знижки',
    desc: 'Гуртові ціни BOXY: −5% від 50 шт, −10% від 100 шт, −15% від 1000 шт, −20% від 5000 шт одного найменування. Дисконтна програма до 15%.',
    lead: 'Знижки на кількість діють на кожен товар каталогу (крім розпродажу) і нараховуються автоматично в кошику.', wide: true,
    content: (R) => `<div class="info-grid">
<div class="info-card"><h2>${I.percent}Знижка на кількість</h2><p style="margin-bottom:12px">На кількість одного найменування товару:</p><table class="disc-table"><thead><tr><th>Кількість</th><th>Знижка</th></tr></thead><tbody>${TIERS.map(([q, d]) => `<tr><td>від ${q.toLocaleString('uk-UA')} шт</td><td>−${d}%</td></tr>`).join('')}</tbody></table></div>
<div class="info-card"><h2>${I.sparkle}Дисконтна програма</h2><p style="margin-bottom:12px">Залежно від суми покупок:</p><table class="disc-table"><thead><tr><th>Сума</th><th>Знижка</th></tr></thead><tbody>${PROGRAM.map(([s, d]) => `<tr><td>${s}</td><td>${d}%</td></tr>`).join('')}</tbody></table></div>
<div class="info-card info-card--wide info-card--accent"><h2>${I.info}Як діють знижки</h2><ul><li>Знижки між собою не плюсуються: персональна та кількісна знижки не сумуються — на момент купівлі діє більша.</li><li>На товари з розпродажу знижка не нараховується.</li><li>Для великих обсягів телефонуйте адміністратору: <a class="link" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a>.</li></ul></div>
</div>`,
    after: (R) => `${wholesaleSection(R, true)}
<section class="section"><div class="container"><div class="lead-box">${rainbow('lead-box__arc')}
<div><span class="eyebrow" style="color:var(--yellow)">Гуртовий запит</span><h2 class="h2" style="margin-top:14px">Розрахуємо гуртову пропозицію</h2><p class="lead" style="margin-top:16px">Надішліть перелік товарів і кількість — підтвердимо наявність, ціну з урахуванням знижки та терміни відправки.</p></div>
${leadForm(R, 'wholesale', { btn: 'Отримати розрахунок', fields: `<div class="form__row">${field('name', 'Ім’я', { auto: 'name' })}${field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' })}</div><div class="form__row">${field('company', 'Компанія / ФОП', { auto: 'organization' })}${field('city', 'Місто', { auto: 'address-level2' })}</div><label class="field"><span>Що і скільки потрібно?</span><textarea class="textarea" name="message" rows="4" placeholder="Напр.: Коробка 200*200*100 крафт — 500 шт; тішью біле — 300 арк."></textarea></label>` })}
</div></div></section>`,
  });

  infoPage({
    slug: 'custom', title: 'Виготовлення упаковки на замовлення', h1: 'Виготовлення на замовлення',
    desc: 'Індивідуальне виготовлення коробок та упаковки від ЛуцькКартон: розмір, конструкція, щільність, марка картону за вашими параметрами. Залиште запит.',
    lead: 'BOXY — магазин виробника ЛуцькКартон. Окрім товарів з каталогу, приймаємо запити на виготовлення пакування за індивідуальними параметрами.', wide: true,
    content: (R) => `<div class="custom" style="margin-bottom:40px">
<div class="custom__info">
<h2 class="h2">Що ми можемо налаштувати</h2>
<div class="params">
<div class="param"><i>${I.ruler}</i>Розмір</div><div class="param"><i>${I.box}</i>Конструкція</div><div class="param"><i>${I.layers}</i>Щільність</div><div class="param"><i>${I.tag}</i>Марка картону</div>
</div>
<ol class="steps" style="grid-template-columns:1fr;margin-top:28px;gap:10px">
<li class="step" style="padding:20px"><h3>Залиште запит</h3><p>Опишіть виріб, розміри та кількість — або просто залиште телефон.</p></li>
<li class="step" style="padding:20px"><h3>Узгодимо параметри</h3><p>Менеджер уточнить конструкцію, картон і терміни.</p></li>
<li class="step step--accent" style="padding:20px"><h3>Виготовимо партію</h3><p>Після погодження параметрів з вашого боку.</p></li>
</ol>
</div>
<div class="custom__blue" style="align-content:center">${leadForm(R, 'custom', { title: 'Запит на виготовлення', btn: 'Надіслати запит', fields: `<div class="form__row">${field('name', 'Ім’я', { auto: 'name' })}${field('phone', 'Телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' })}</div><div class="form__row">${field('size', 'Розмір (Д×Ш×В), мм', { ph: '200×200×100' })}${field('qty', 'Кількість, шт', { type: 'number', attrs: 'min="1" inputmode="numeric"' })}</div><label class="field"><span>Опишіть, що потрібно</span><textarea class="textarea" name="message" rows="4" placeholder="Тип коробки, матеріал, колір, для чого упаковка…"></textarea></label>`, note: 'Запити опрацьовуємо пн–пт. Субота та неділя — вихідні.' })}</div>
</div>
<div class="info-grid">
<div class="info-card"><h2>${I.phone}Зв’язатися напряму</h2><p>Для індивідуального замовлення — телефон адміністратора:</p><p style="margin-top:10px"><a class="footer__tel" style="color:var(--ink)" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a></p><p style="margin-top:10px">Для пропозицій щодо співпраці: <a class="link" href="mailto:${SITE.emailMain}">${SITE.emailMain}</a></p></div>
<div class="info-card info-card--accent"><h2>${I.info}Зверніть увагу</h2><p>Товари, виготовлені або замовлені за індивідуальними параметрами (розмір, конструкція, щільність, марка картону тощо) та погоджені з боку клієнта, не підлягають обміну або поверненню.</p></div>
</div>`,
  });

  infoPage({
    slug: 'refunds', title: 'Обмін та повернення', h1: 'Обмін та повернення',
    desc: 'Умови обміну та повернення товару в BOXY: 14 календарних днів, повернення через «Нову Пошту», повернення коштів до 3 робочих днів.',
    lead: 'Повернути або обміняти товар можна протягом 14 календарних днів з моменту покупки.',
    content: (R) => `<div class="info-grid">
<div class="info-card"><h2>${I.checkCircle}Товар підлягає поверненню, якщо</h2><ul><li>з моменту покупки не минуло 14 календарних днів;</li><li>товар не був у використанні;</li><li>збережено оригінальний вигляд;</li><li>є чек або інший документ, що підтверджує покупку.</li></ul></div>
<div class="info-card"><h2>${I.close}Не підлягають обміну</h2><ul><li>товари, виготовлені або замовлені за індивідуальними параметрами (розмір, конструкція, щільність, марка картону тощо) та погоджені з боку клієнта;</li><li>товари, пошкоджені під час транспортування — відповідальність і компенсацію несе компанія-перевізник.</li></ul></div>
<div class="info-card"><h2>${I.info}Гарантійний випадок</h2><p style="margin-bottom:8px">Підстава для повернення або обміну товару неналежної якості:</p><ul><li>виробничий брак;</li><li>невідповідність товару опису на сайті.</li></ul><p style="margin:12px 0 8px">Не є гарантійним випадком:</p><ul><li>механічні пошкодження, нанесені покупцем;</li><li>неправильне використання або зберігання;</li><li>зміна параметрів через власну помилку при замовленні.</li></ul></div>
<div class="info-card"><h2>${I.card}Повернення коштів</h2><ul><li>Здійснюється після отримання товару продавцем.</li><li>Кошти надходять на банківську картку фізичної особи або розрахунковий рахунок ФОП чи ТОВ, з якого було здійснено платіж.</li><li>Термін повернення — до 3 робочих днів з моменту отримання товару.</li></ul></div>
<div class="info-card info-card--wide"><h2>${I.ret}Як повернути через «Нову Пошту»</h2>
<ol class="steps" style="margin-top:8px"><li class="step"><h3>Повідомте нас</h3><p>про намір повернути або обміняти товар.</p></li><li class="step"><h3>Надішліть посилку</h3><p>Оформіть «Легке повернення» та обов’язково вкажіть номер декларації.</p></li><li class="step"><h3>Перевірка — 3 дні</h3><p>Протягом 3 робочих днів перевіримо товар.</p></li><li class="step step--accent"><h3>Кошти або обмін</h3><p>Повернемо кошти або надішлемо інший товар.</p></li></ol>
<p class="muted" style="margin-top:16px">Витрати на доставку у випадку товару належної якості сплачує покупець, у випадку неналежної — продавець.</p></div>
<div class="info-card info-card--wide info-card--accent"><h2>${I.phone}З усіх питань повернення</h2><p>Телефон: <a class="link" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a> · E-mail: <a class="link" href="mailto:${SITE.emailShop}">${SITE.emailShop}</a></p></div>
</div>`,
  });

  infoPage({
    slug: 'about', title: 'Про компанію BOXY', h1: 'Про BOXY',
    desc: 'BOXY — магазин упаковки виробника ЛуцькКартон. Шоуруми у Луцьку, Львові та Чернівцях, доставка по всій Україні.',
    lead: 'Привіт, я BOXY, і я дуже люблю ховати все у красиву упаковку.', wide: true,
    content: (R) => `<div class="story" style="margin-bottom:56px">
<div class="prose" style="font-size:1.1rem">
<p>А в ній, щоб були подарунки, іграшки, речі, одяг, їжа, книжки, картини, взуття… І з бантиками обов’язково. Або без. Якщо ви не любите бантиків.</p>
<p>А ще можна у красиві пакетики і дерев’яні коробочки… Мммм… Бо люблю, коли красиво.</p>
<p>BOXY — магазин упаковки компанії <b>ЛуцькКартон</b>. У каталозі — ${TOTAL}+ товарів: подарункові коробки, гофроящики, пакети, стрічки, тішью, листівки, вироби з дерева та шпону. Працюємо в роздріб і гуртом, приймаємо запити на індивідуальне виготовлення.</p>
<div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:24px"><a class="btn" href="${R}catalog/">Перейти до каталогу ${I.arrow}</a><a class="btn btn--ghost" href="${R}pages/contacts/">Контакти</a></div>
</div>
<figure class="poem" style="margin:0"><p>Їжака і дикобраза,<br>І слона і три алмази —<br>Запакуйте все й відразу.<br>Нестандартно і яскраво,<br>Так летить моя уява.<br>Лиш прийдіть сюди сміливо,<br>Й я придумаю вам диво.</p><small>— BOXY</small></figure>
</div>
<h2 class="h2" style="margin-bottom:24px">Де нас знайти</h2>
${roomsBlock(R)}
<div class="info-grid" style="margin-top:16px">
<div class="info-card"><h3>${I.box}ЛуцькКартон</h3><p>43000, Волинська обл., м. Луцьк, вул. Гребінки, 12</p><p style="margin-top:8px"><a class="link" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a> · <a class="link" href="mailto:${SITE.emailMain}">${SITE.emailMain}</a></p></div>
<div class="info-card"><h3>${I.box}ЛуцькКартон Львів</h3><p>79000, Львівська обл., м. Львів, вул. Володимира Великого, 1</p><p style="margin-top:8px"><a class="link" href="${tel('+380 67 980 6833')}">+380 67 980 6833</a> · <a class="link" href="mailto:${SITE.emailMain}">${SITE.emailMain}</a></p></div>
</div>`,
    after: (R) => leadBox(R),
  });

  infoPage({
    slug: 'contacts', title: 'Контакти та шоуруми', h1: 'Контакти',
    desc: `Телефон BOXY: ${SITE.phoneMain}. Шоуруми у Луцьку (вул. Гребінки, 12), Львові (вул. Володимира Великого, 1), Чернівцях (вул. Головна, 187).`,
    lead: 'Телефонуйте, пишіть або приходьте в шоурум — допоможемо з вибором упаковки.', wide: true,
    content: (R) => `<div class="info-grid info-grid--3" style="margin-bottom:40px">
<div class="info-card"><h2>${I.phone}Адміністратор</h2><p>Індивідуальні замовлення, великі обсяги</p><a class="footer__tel" style="color:var(--ink);margin-top:10px" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a></div>
<div class="info-card"><h2>${I.info}Довідки</h2><p>Наявність, замовлення, доставка</p><a class="footer__tel" style="color:var(--ink);margin-top:10px" href="${tel(SITE.phoneInfo)}">${SITE.phoneInfo}</a></div>
<div class="info-card"><h2>${I.mail}E-mail</h2><p>Співпраця: <a class="link" href="mailto:${SITE.emailMain}">${SITE.emailMain}</a></p><p style="margin-top:6px">Питання та повернення: <a class="link" href="mailto:${SITE.emailShop}">${SITE.emailShop}</a></p></div>
</div>
<h2 class="h2" style="margin-bottom:24px">Шоуруми</h2>
${roomsBlock(R)}
<div class="info-card" style="margin-top:16px"><h3>${I.box}Склад у Луцьку</h3><p>вул. Тараса Бульби-Боровця, 11 · <a class="link" href="${tel(SITE.phoneMain)}">${SITE.phoneMain}</a></p></div>
<div class="lead-box" id="feedback" style="margin-top:56px">${rainbow('lead-box__arc')}
<div><span class="eyebrow" style="color:var(--yellow)">Зворотний зв’язок</span><h2 class="h2" style="margin-top:14px">Напишіть свої пропозиції та побажання</h2><p class="lead" style="margin-top:16px">Читаємо кожне повідомлення. Якщо потрібна швидка відповідь — краще зателефонуйте.</p></div>
${leadForm(R, 'feedback', { btn: 'Надіслати', fields: `<div class="form__row">${field('name', 'Ваше ім’я', { req: true, auto: 'name' })}${field('email', 'Електронна пошта', { type: 'email', req: true, auto: 'email' })}</div><label class="field"><span>Повідомлення <em>*</em></span><textarea class="textarea" name="message" rows="4" required></textarea></label>`, success: 'Дякуємо за повідомлення!', successText: 'Ми отримали ваш відгук і відповімо на вказаний e-mail.' })}
</div>`,
  });
  // the old /pages/feedback URL now lives on the contacts page
  write('pages/feedback/index.html', `<!doctype html><html lang="uk"><head><meta charset="utf-8"><title>Зворотний зв’язок — BOXY</title><meta name="robots" content="noindex"><link rel="canonical" href="${SITE.url}/pages/contacts/"><meta http-equiv="refresh" content="0;url=../contacts/#feedback"></head><body><a href="../contacts/#feedback">Зворотний зв’язок</a></body></html>`);

  infoPage({
    slug: 'franchising', title: 'Франчайзинг BOXY', h1: 'Франчайзинг',
    desc: 'Відкрийте магазин упаковки BOXY у своєму місті. Заповніть анкету щодо співпраці у форматі франчайзингу.',
    lead: 'Заповніть анкету щодо потенційної співпраці у форматі франчайзингу з BOXY — ми зв’яжемося з вами.',
    content: (R) => `<div class="info-grid" style="margin-bottom:24px">
<div class="info-card"><h2>${I.shop}Приміщення</h2><p>Для відкриття нового магазину BOXY потрібне приміщення площею не менше <b>150 м²</b>.</p></div>
<div class="info-card"><h2>${I.pin}Мережа сьогодні</h2><p>Шоуруми BOXY працюють у Луцьку, Львові та Чернівцях.</p></div>
</div>
${leadForm(R, 'franchise', { title: 'Анкета партнера', btn: 'Надіслати анкету', note: '', fields: `
${field('name', '1. Ваше ім’я та прізвище', { req: true, auto: 'name' })}
${field('city', '2. У якому місті (країні) ви б хотіли відкрити магазин BOXY?', { req: true })}
<fieldset class="field" style="border:0;padding:0;margin:0"><legend style="font-size:14px;font-weight:600;color:var(--ink-2);margin-bottom:6px">3. Чи володієте / користуєтесь ви приміщенням площею не менше 150 м²?</legend><div class="radio-cards" style="grid-template-columns:1fr 1fr 1fr"><label class="radio-card"><input type="radio" name="premises" value="Так" checked><b>Так</b></label><label class="radio-card"><input type="radio" name="premises" value="Ні"><b>Ні</b></label><label class="radio-card"><input type="radio" name="premises" value="Шукаю"><b>Шукаю</b></label></div></fieldset>
<label class="field"><span>4. Чи є у вас досвід управління роздрібним продажем чи іншим бізнесом?</span><textarea class="textarea" name="experience" rows="3"></textarea></label>
<div class="form__row">${field('phone', '5. Контактний телефон', { type: 'tel', req: true, auto: 'tel', ph: '+38 (0__) ___-__-__' })}${field('email', '6. Контактний e-mail', { type: 'email', req: true, auto: 'email' })}</div>` })}`,
  });

  const pol = fs.readFileSync(path.join(ROOT, 'data/privacy.html'), 'utf8');
  infoPage({ slug: 'privacy-policy', title: 'Політика конфіденційності', h1: 'Політика конфіденційності', desc: 'Політика конфіденційності інтернет-магазину boxy.ua: які персональні дані ми збираємо та як їх захищаємо.', content: `<div class="prose">${pol}</div>` });
}

// ---------- 404 ----------
// GitHub Pages serves /404.html for any missing path, so its relative links are resolved
// through a <base> computed at runtime (site root on a custom domain, /<repo>/ on github.io).
function notFound() {
  layout({
    path: '', file: '404.html', noSitemap: true, title: 'Сторінку не знайдено', desc: 'Сторінку не знайдено.',
    extraHead: `<script>(function(){var l=location.pathname,m=l.match(/^(.*?\\/docs\\/)/),p=l.split('/');var b=m?m[1]:(location.hostname.slice(-10)==='github.io'&&p[1])?'/'+p[1]+'/':'/';document.write('<base href="'+b+'">');})()</script>\n`,
    body: (R) => `<section class="section container" style="text-align:center;max-width:720px">
${rainbow('', 22).replace('<svg ', '<svg style="width:220px;margin:0 auto 24px" ')}
<h1 class="h1">Ой, тут порожня коробка</h1>
<p class="lead" style="margin-top:16px">Сторінку не знайдено — можливо, товар змінив адресу. Спробуйте пошук або перейдіть до каталогу.</p>
<form class="search" action="${R}search/" role="search" style="margin:28px auto 0;max-width:560px"><div class="search__field" style="height:56px">${I.search}<input type="search" name="q" placeholder="Пошук товарів" aria-label="Пошук товарів"><button type="submit">Знайти</button></div></form>
<div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;margin-top:24px"><a class="btn" href="${R}catalog/">До каталогу</a><a class="btn btn--ghost" href="${R}">На головну</a></div>
</section>`,
  });
}

// ---------- assets / data ----------
function assets() {
  copyDir(path.join(ROOT, 'src/assets'), path.join(OUT, 'assets'));
  // compact search index: [slug, name, price, old, img, unit, ws, id, stock]
  const idx = Object.values(P).map((p) => [p.slug, p.name, p.price, p.old || 0, short(p), p.unit, p.ws && !p.old ? 1 : 0, p.id, p.stock, p.new ? 1 : 0]);
  write('assets/data/search.json', JSON.stringify(idx));
  write('robots.txt', PROD ? `User-agent: *\nAllow: /\nDisallow: /cart/\nDisallow: /search/\nSitemap: ${SITE.url}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n');
  write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${SITEMAP.filter((u) => !/^(cart|search)\//.test(u)).map((u) => `<url><loc>${SITE.url}/${u}</loc></url>`).join('\n')}\n</urlset>\n`);
  write('.nojekyll', '');
  write('assets/img/icons.svg', SPRITE);
}

// ---------- run ----------
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
home(); catalogIndex(); categories(); products(); cart(); search(); pages(); notFound(); assets();
console.log(`Built ${SITEMAP.length} pages → docs/ (${PROD ? 'production' : 'preview, noindex'})`);
