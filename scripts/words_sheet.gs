// Lets the "New words" GitHub Action write definitions into this sheet.
//
// Extensions > Apps Script, paste this in, then:
//   1. Project Settings > Script properties: add SECRET, any long random string.
//   2. Deploy > New deployment > Web app. Execute as: Me. Access: Anyone.
//   3. In the ben-report repo's Actions secrets, save the web app URL as
//      WORDS_SCRIPT_URL and the same string as WORDS_SCRIPT_SECRET.
//
// It only fills blank cells, so anything typed by hand is safe.

function doPost(e) {
  const body = JSON.parse(e.postData.contents);
  const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
  if (!secret || body.secret !== secret) return reply({ error: 'wrong secret' });

  const sheet = SpreadsheetApp.getActive().getSheetByName('Words');
  const values = sheet.getDataRange().getValues();
  const header = values[0].map(h => String(h).trim().toLowerCase());
  const tidy = w => String(w).trim().replace(/\s+/g, ' ').normalize('NFC').toLowerCase();
  let written = 0;

  body.updates.forEach(update => {
    const row = values.findIndex((r, i) => i > 0 && tidy(r[header.indexOf('word')]) === tidy(update.word));
    if (row < 0 || String(values[row][header.indexOf('definition')]).trim()) return;
    ['type', 'definition', 'date'].forEach(name => {
      const col = header.indexOf(name);
      if (col < 0 || String(values[row][col]).trim()) return;
      const cell = sheet.getRange(row + 1, col + 1);
      // Plain text, so a date keeps its day/month order whatever the locale.
      cell.setNumberFormat('@').setValue(update[name]);
      if (name === 'definition' && update.note) cell.setNote(update.note);
    });
    written++;
  });
  return reply({ written: written });
}

function reply(data) {
  return ContentService.createTextOutput(JSON.stringify(data))
    .setMimeType(ContentService.MimeType.JSON);
}
