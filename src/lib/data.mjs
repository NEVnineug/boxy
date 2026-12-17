// Business facts — all taken from the current boxy.ua pages (about, delivery, refunds,
// franchising, footer, home banners). Nothing here is invented.
export const SITE = {
  name: 'BOXY',
  url: 'https://boxy.ua',
  tagline: 'Магазин упаковки',
  phoneMain: '+380 67 334 1513',      // адміністратор, індивідуальні замовлення, Луцьк
  phoneInfo: '+380 67 332 0414',      // телефон для довідок
  emailMain: 'shopkarton@gmail.com',  // співпраця, політика
  emailShop: 'lutsk.boxy@gmail.com',  // питання, повернення
  social: {
    fb: 'https://www.facebook.com/boxy.ua/',
    ig: 'https://www.instagram.com/boxy.ua/',
    yt: 'https://www.youtube.com/channel/UCkvwmYtQV1bdcWRcPUti32A',
    x: 'https://twitter.com/Lutskkarton',
  },
  minOrder: 400,
  onlineFee: 2.5,
};

export const tel = (p) => 'tel:' + p.replace(/[^\d+]/g, '');

export const ROOMS = [
  { city: 'Луцьк', tag: 'Шоурум + склад', addr: 'вул. Гребінки, 12', full: '43000, Волинська обл., м. Луцьк, вул. Гребінки, 12', phone: '+380 67 334 1513', email: 'shopkarton@gmail.com', hours: [['Пн–Сб', '10:00–19:00'], ['Нд', '10:00–17:00']], extra: 'Склад: вул. Тараса Бульби-Боровця, 11' },
  { city: 'Львів', tag: 'Шоурум', addr: 'вул. Володимира Великого, 1', full: '79000, Львівська обл., м. Львів, вул. Володимира Великого, 1', phone: '+380 67 980 6833', email: 'boxy.lviv@gmail.com', hours: [['Пн–Сб', '10:00–19:00'], ['Нд', '10:00–17:00']] },
  { city: 'Чернівці', tag: 'Шоурум', addr: 'вул. Головна, 187', full: '58000, Чернівецька обл., м. Чернівці, вул. Головна, 187', phone: '+380 97 661 5626', email: 'boxy.chernivtsi@gmail.com', hours: [['Пн–Нд', '10:00–19:00']] },
];
export const mapUrl = (r) => 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`BOXY ${r.full}`);

// Quantity discount per item (from delivery page + product pages)
export const TIERS = [[50, 5], [100, 10], [1000, 15], [5000, 20]];
// Cumulative discount program (from delivery page)
export const PROGRAM = [['5 000 – 9 999 грн', 3], ['10 000 – 24 999 грн', 5], ['25 000 – 49 999 грн', 7], ['50 000 – 99 999 грн', 10], ['від 100 000 грн', 15]];

// Holiday schedule from the current home-page banner. Hidden automatically after `until`.
export const HOLIDAY = {
  until: '2027-01-02',
  title: 'Графік роботи BOXY на свята',
  rooms: [['24 грудня', '10:00–15:00'], ['31 грудня', '10:00–15:00'], ['25 грудня', 'вихідний'], ['1 січня', 'вихідний']],
  online: [['24 грудня', 'відправка до 12:00'], ['25 грудня', 'відправки не здійснюються'], ['30 грудня', 'останній день відправок у 2026']],
};

// Information architecture: original 18 flat categories, grouped by purpose.
export const GROUPS = [
  { title: 'Сезонні колекції', cats: ['new-year', 'chorna-p-yatnicya', 'velikden-2026'] },
  { title: 'Коробки', cats: ['boxes', 'korobki-premium', 'korobki-z-paliturnogo-kartonu-1', 'flowers-packages', 'tovar-tizhnya', 'podarunkovi-sertifikati'] },
  { title: 'Для бізнесу', cats: ['cardboard', 'trapeciji-dlya-kvitiv', 'packing-materials'] },
  { title: 'Пакування та декор', cats: ['packages', 'napovnyuvach-tishyu', 'strichki-5', 'listivki-birki'] },
  { title: 'Дерево та шпон', cats: ['wood', 'virobi-zi-shponu'] },
];

// New-year collection tiles (photos & links from the home-page slider of boxy.ua)
export const COLLECTIONS = [
  { img: 'kolekciya-2027', title: 'Новорічна колекція 2027', sub: 'Казковий час', href: 'categories/new-year/kolekciya-kazkoviy-chas-2026/', big: true },
  { img: 'lodyaniki', title: 'Колекція «Льодяники»', sub: 'Великий вибір розмірів', href: 'categories/new-year/kolekciya-lodyaniki-2026/' },
  { img: 'kolekciya-140', title: 'Коробки 140×140×70 мм', sub: 'Для найтепліших побажань', href: 'categories/new-year/kolekciya-140-140-70-mm-n-r/' },
  { img: 'pakety', title: 'Картонні пакети', sub: 'Свято вже в дорозі', href: 'categories/new-year/kartonni-paketi-n-r/' },
  { img: 'chas-dlya-rizdva', title: 'Колекція «Преміум»', sub: 'Час для Різдва', href: 'categories/new-year/kolekciya-premium-n-r/' },
  { img: 'kolekciya-100', title: 'Колекція 110–240 мм', sub: 'Коробки з віконцем', href: 'categories/new-year/kolekciya-110-240-mm-n-r/' },
  { img: 'malenki-dyva', title: 'Колекція 180×120×80 мм', sub: 'Готуємось до маленьких див', href: 'categories/new-year/kolekciya-180-120-80-mm-n-r/' },
  { img: 'magiya-svyata', title: 'Листівки, бірки, наліпки', sub: 'Магія свята у кожній деталі', href: 'categories/new-year/listivki-birki-nalipki-novorichni/' },
  { img: 'taksy', title: 'Коробка «Такси» 300×300×80', sub: 'Даруй затишок у кожній коробочці', href: 'products/korobka-300-300-80-mm-novorichna-taksa/' },
];
