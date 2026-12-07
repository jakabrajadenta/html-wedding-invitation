/**
 * Penampung ucapan & RSVP undangan Elsha & Jaka di Google Sheets.
 *
 * Cara pakai: buka Google Sheet kosong > Ekstensi > Apps Script, tempel seluruh isi file ini,
 * simpan, lalu Deploy > Deployment baru > Aplikasi web
 *   - Jalankan sebagai: Saya
 *   - Siapa yang memiliki akses: Siapa saja
 * Salin URL aplikasi web (berakhiran /exec) ke "rsvp.wishesEndpoint" di data/wedding.json.
 *
 * Moderasi: isi kolom "Sembunyikan" dengan apa saja (misalnya "x") untuk menyembunyikan satu ucapan.
 */

const SHEET_NAME = 'Ucapan';
const HEADERS = ['Waktu', 'Nama', 'Kehadiran', 'Jumlah', 'Ucapan', 'Kirim ke', 'Sembunyikan'];
const ATTEND_OPTIONS = ['Insya Allah hadir', 'Mohon maaf, belum dapat hadir'];
const NAME_MAX = 60;
const MESSAGE_MAX = 300;
const LIST_MAX = 300;
const POSTS_PER_MINUTE = 30;

function getSheet_() {
  const book = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = book.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold');
  }
  return sheet;
}

function json_(body) {
  return ContentService.createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}

// Teks yang diawali = + - @ bisa dibaca Sheets sebagai rumus; tanda petik membuatnya teks biasa.
function safeText_(value, max) {
  const text = String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function plainText_(value) {
  const text = String(value == null ? '' : value);
  return text.charAt(0) === "'" ? text.slice(1) : text;
}

function readWishes_() {
  const sheet = getSheet_();
  const rows = sheet.getLastRow() - 1;
  if (rows < 1) return [];
  const values = sheet.getRange(2, 1, rows, HEADERS.length).getValues();
  const wishes = [];
  for (let i = values.length - 1; i >= 0 && wishes.length < LIST_MAX; i -= 1) {
    const [time, name, attend, count, message, , hidden] = values[i];
    if (hidden || !name) continue;
    wishes.push({
      name: plainText_(name),
      attend: String(attend),
      count: Number(count) || 0,
      message: plainText_(message),
      date: time instanceof Date ? time.toISOString() : String(time),
    });
  }
  return wishes;
}

function doGet() {
  return json_({ ok: true, wishes: readWishes_() });
}

function doPost(e) {
  let data;
  try {
    data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (error) {
    return json_({ ok: false, error: 'Format tidak dikenali.' });
  }

  // Kolom jebakan: manusia tidak melihatnya, bot biasanya mengisinya.
  if (data.website) return json_({ ok: true, wishes: [] });

  const name = safeText_(data.name, NAME_MAX);
  const attend = ATTEND_OPTIONS.indexOf(data.attend) >= 0 ? data.attend : '';
  const message = safeText_(data.message, MESSAGE_MAX);
  const to = safeText_(data.to, 20);
  const count = attend === ATTEND_OPTIONS[0] ? Math.min(10, Math.max(1, Number(data.count) || 1)) : 0;
  if (!name || !attend) return json_({ ok: false, error: 'Nama dan kehadiran wajib diisi.' });

  const cache = CacheService.getScriptCache();
  const minuteKey = 'posts-' + Math.floor(Date.now() / 60000);
  const posted = Number(cache.get(minuteKey) || 0);
  if (posted >= POSTS_PER_MINUTE) return json_({ ok: false, error: 'Terlalu banyak kiriman, coba sebentar lagi.' });
  cache.put(minuteKey, String(posted + 1), 120);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = getSheet_();
    // Kiriman ulang yang sama (nama dan ucapan identik) tidak dicatat dua kali.
    const rows = sheet.getLastRow() - 1;
    if (rows > 0) {
      const recent = sheet.getRange(Math.max(2, sheet.getLastRow() - 49), 2, Math.min(rows, 50), 4).getValues();
      const same = recent.some((row) => plainText_(row[0]).toLowerCase() === plainText_(name).toLowerCase()
        && plainText_(row[3]) === plainText_(message));
      if (same) return json_({ ok: true, duplicate: true, wishes: readWishes_() });
    }
    sheet.appendRow([new Date(), name, attend, count, message, to, '']);
  } finally {
    lock.releaseLock();
  }
  return json_({ ok: true, wishes: readWishes_() });
}
