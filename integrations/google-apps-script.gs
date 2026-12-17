/**
 * BOXY — приймач заявок із сайту (Google Apps Script).
 *
 * Що робить: кожна заявка (дзвінок, купити в 1 клік, замовлення з кошика, гурт,
 * виготовлення на замовлення, франчайзинг, зворотний зв'язок) записується рядком
 * у Google-таблицю і дублюється листом на NOTIFY_EMAIL.
 *
 * Як підключити (5 хвилин):
 *  1. Створіть Google-таблицю → Розширення → Apps Script, вставте цей код.
 *  2. Вкажіть NOTIFY_EMAIL нижче.
 *  3. Розгорнути → Нове розгортання → Тип «Веб-застосунок»,
 *     «Виконувати як: я», «Доступ: усі». Скопіюйте URL.
 *  4. Вставте URL у src/assets/js/config.js → leadEndpoint і перезберіть сайт (npm run build).
 */
var NOTIFY_EMAIL = 'shopkarton@gmail.com';

function doPost(e) {
  var lead = JSON.parse(e.postData.contents);
  var d = lead.data || {};
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName('Заявки') ||
    SpreadsheetApp.getActiveSpreadsheet().insertSheet('Заявки');
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(['Дата', 'Тип', 'Ім’я', 'Телефон', 'E-mail', 'Місто', 'Доставка', 'Оплата', 'Сума, грн', 'Товари / деталі', 'Повідомлення', 'Сторінка']);
  }
  var details = d.cart || d.product || [d.size, d.qty, d.company, d.premises, d.experience].filter(String).join(' · ');
  sheet.appendRow([new Date(), lead.label, d.name || '', d.phone || '', d.email || '', d.city || d.pickup || '',
    d.delivery || '', d.payment || '', d.total || '', details || '', d.message || '', lead.page]);

  var body = Object.keys(d).filter(function (k) { return k !== 'items' && k !== 'consent' && d[k]; })
    .map(function (k) { return k + ': ' + d[k]; }).join('\n') + '\n\nСторінка: ' + lead.page;
  MailApp.sendEmail(NOTIFY_EMAIL, 'BOXY — ' + lead.label + (d.phone ? ' (' + d.phone + ')' : ''), body);

  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
