/** @OnlyCurrentDoc */
// Saves ecopurify.io popup form leads to the "Website Leads" tab.
const TAB = 'Website Leads';

function doGet() { return reply_({ ok: true, service: 'EcoPurify website leads' }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.app === 'sales') return salesApi_(d); // EcoPurify One app
    if (d.app === 'customer') return custApi_(d); // the customers' own app
    if (d.website) return reply_({ ok: true }); // hidden box filled in: spam
    let phone = String(d.phone || '').replace(/[^0-9]/g, '').replace(/^00/, '');
    if (/^0[0-9]{10}$/.test(phone)) phone = '92' + phone.slice(1);
    const name = clean_(d.name, 80);
    if (!name || phone.length < 10 || phone.length > 15) return reply_({ ok: false, error: 'invalid' });
    lock.waitLock(15000);
    const sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB);
    const row = sh.getLastRow() + 1;
    sh.getRange(row, 1, 1, 7).setValues([[new Date(), "'" + name, "'+" + phone, "'" + clean_(d.area, 100),
      "'" + clean_(d.product, 80), "'" + clean_(d.brand, 80), "'" + clean_(d.page, 120)]]);
    sh.getRange(row, 12).setFormula('=HYPERLINK("https://wa.me/' + phone + '","Open chat")');
    SpreadsheetApp.flush();
    return reply_({ ok: true });
  } catch (err) {
    return reply_({ ok: false, error: 'failed' });
  } finally {
    lock.releaseLock();
  }
}

function clean_(v, max) { return String(v || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, max); }
function reply_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
