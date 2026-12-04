/**
 * Golden Paws Lead Automations
 *
 * Standalone Google Apps Script project, NOT deployed from this repo.
 * Lives at script.google.com under goldenpawslexington@gmail.com and reads
 * the Google Sheet that the Tally "Golden Paws New Client Request" form
 * writes to, via SpreadsheetApp.openById(). This file is a tracked copy for
 * documentation/recovery: edit in the Apps Script editor and paste the
 * result back here, since Apps Script does not deploy from git.
 *
 * What it does: every 10 minutes (time-based trigger, see createTrigger),
 * scans the Sheet for rows with an email and no "Confirmation Sent"
 * timestamp, sends a branded HTML confirmation email from the Golden Paws
 * Gmail account, and marks the row so it never double-sends.
 *
 * Columns are found by their header text (NAME_HEADERS, EMAIL_HEADER,
 * CONFIRMATION_HEADER), so reordering columns does not break it. Renaming
 * a form question does: update the constant to match.
 *
 * Duplicate submissions: Tally writes one row per submit, so rows are also
 * de-duplicated by email address within DUPLICATE_WINDOW_MS; later rows
 * are stamped but not emailed.
 *
 * Setup:
 *   1. SHEET_ID is the response Sheet of the new form (the long ID in its URL).
 *   2. Run `createTrigger` once to install the 10-minute trigger (it also
 *      clears any duplicate).
 *   3. Authorize Gmail + Sheets access when prompted (signed in as
 *      goldenpawslexington@gmail.com).
 */

const SHEET_ID = '17nKL2eX3hmKgdqrSacsJHelRnwFy2vpoT9lIM8RjHLo';
const SHEET_NAME = 'Sheet1';
// Header text in row 1. These must match the Tally question titles.
// The sheet was created while the question was called "Name"; it is now "Full Name".
// Both are accepted, in case Tally keeps the old header or adds a new column.
const NAME_HEADERS = ['Full Name', 'Name'];
const EMAIL_HEADER = 'Email';
const CONFIRMATION_HEADER = 'Confirmation Sent'; // added by ensureColumns_
const BUSINESS_NAME = 'Golden Paws Pet Grooming';
const BUSINESS_PHONE = '(781) 274-9144';
const BUSINESS_PHONE_TEL = '7812749144';
const BUSINESS_ADDRESS = '395 Lowell St, Lexington, MA';
const WEBSITE_URL = 'https://goldenpawspetgrooming.com';
const FROM_NAME = 'Golden Paws Pet Grooming';
// If the same email submits twice inside this window, only the first row gets a
// confirmation. Tally records each submission as its own row, so a client who
// taps submit twice (seen 2026-10-12, two rows three minutes apart) otherwise
// receives two identical emails. Later rows are still stamped so the scan does
// not retry them forever.
const DUPLICATE_WINDOW_MS = 6 * 60 * 60 * 1000; // 6 hours

function getIntakeSheet_() {
  return SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_NAME);
}

// Returns 0-based column indexes, adding the confirmation column if missing.
function ensureColumns_(sheet) {
  const header = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0]
    .map(function (h) { return String(h).trim().toLowerCase(); });
  const find = function (title) { return header.indexOf(title.toLowerCase()); };

  const cols = {
    names: NAME_HEADERS.map(find).filter(function (i) { return i >= 0; }),
    email: find(EMAIL_HEADER),
    confirmation: find(CONFIRMATION_HEADER)
  };
  if (!cols.names.length || cols.email < 0) {
    throw new Error('Sheet is missing a name column or the "' + EMAIL_HEADER + '" column');
  }
  if (cols.confirmation < 0) {
    cols.confirmation = header.length;
    sheet.getRange(1, cols.confirmation + 1).setValue(CONFIRMATION_HEADER);
  }
  return cols;
}

function escapeHtml_(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildConfirmationPlainText_(firstName) {
  return [
    'Hi ' + firstName + ',',
    '',
    'Thank you for contacting ' + BUSINESS_NAME + '! We received your request.',
    '',
    'We will text you from ' + BUSINESS_PHONE + ' to set up your appointment. After that, we will send you our full new client form.',
    '',
    'Current rabies, bordetella, and distemper vaccine records are required before your appointment.',
    '',
    'Want to reach us first? Call or text ' + BUSINESS_PHONE + '.',
    '',
    'Visit our website: ' + WEBSITE_URL,
    '',
    'Talk soon,',
    BUSINESS_NAME
  ].join('\n');
}

function buildConfirmationHtml_(firstName) {
  return ''
    + '<div style="margin:0;padding:24px 12px;background:#FAF5EC;font-family:Arial,Helvetica,sans-serif;">'
    + '<div style="max-width:480px;margin:0 auto;">'
    + '<div style="background:#1B3A6B;border-radius:8px 8px 0 0;padding:20px 24px;text-align:center;">'
    + '<span style="color:#ffffff;font-size:20px;font-weight:700;">Golden Paws <span style="color:#C9A040;">Pet Grooming</span></span>'
    + '</div>'
    + '<div style="background:#ffffff;padding:28px 24px;border-radius:0 0 8px 8px;">'
    + '<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2A2A2A;">Hi ' + escapeHtml_(firstName) + ',</p>'
    + '<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2A2A2A;">Thank you for contacting ' + BUSINESS_NAME + '! We received your request.</p>'
    + '<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:#2A2A2A;"><strong>We will text you from ' + BUSINESS_PHONE + '</strong> to set up your appointment. After that, we will send you our full new client form. Current rabies, bordetella, and distemper vaccine records are required before your appointment.</p>'
    + '<p style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#2A2A2A;">Want to reach us first? Call or text us at <a href="tel:' + BUSINESS_PHONE_TEL + '" style="color:#1B3A6B;font-weight:600;text-decoration:none;">' + BUSINESS_PHONE + '</a>.</p>'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0;">'
    + '<tr><td align="center">'
    + '<a href="' + WEBSITE_URL + '" style="display:inline-block;background:#C9A040;color:#1B3A6B;font-weight:700;font-size:15px;text-decoration:none;padding:14px 32px;border-radius:6px;">Visit Our Website</a>'
    + '</td></tr>'
    + '</table>'
    + '</div>'
    + '<p style="text-align:center;font-size:12px;line-height:1.6;color:#8A8A8A;margin:16px 12px 0;">'
    + BUSINESS_NAME + ' &middot; ' + BUSINESS_ADDRESS + '<br>'
    + '<a href="' + WEBSITE_URL + '" style="color:#1B3A6B;text-decoration:none;">' + WEBSITE_URL.replace('https://', '') + '</a>'
    + '</p>'
    + '</div>'
    + '</div>';
}

function sendNewClientConfirmations() {
  const sheet = getIntakeSheet_();
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return;

  const cols = ensureColumns_(sheet);
  const numRows = lastRow - 1;
  const data = sheet.getRange(2, 1, numRows, sheet.getLastColumn()).getValues();

  // Most recent confirmation already on the sheet per email address, so a repeat
  // submission from the same person is recognised across runs, not just within one.
  const lastConfirmed = {};
  data.forEach(function (row) {
    const addr = String(row[cols.email] || '').trim().toLowerCase();
    const sentAt = row[cols.confirmation];
    if (!addr || !(sentAt instanceof Date)) return;
    if (!lastConfirmed[addr] || sentAt > lastConfirmed[addr]) {
      lastConfirmed[addr] = sentAt;
    }
  });

  data.forEach(function (row, i) {
    const rowNum = i + 2;
    const email = row[cols.email];
    const alreadySent = row[cols.confirmation];
    if (!email || alreadySent) return;

    const addr = String(email).trim().toLowerCase();
    const previous = lastConfirmed[addr];
    if (previous && (Date.now() - previous.getTime()) < DUPLICATE_WINDOW_MS) {
      // Duplicate submission. Stamp the row so it is not rescanned every 10
      // minutes, but send nothing: this person already has their confirmation.
      sheet.getRange(rowNum, cols.confirmation + 1).setValue(previous);
      console.log('Skipped duplicate confirmation for ' + addr + ' (row ' + rowNum + ')');
      return;
    }

    const fullName = cols.names
      .map(function (c) { return String(row[c] || '').trim(); })
      .filter(Boolean)[0] || '';
    const firstName = fullName.split(/\s+/)[0] || 'there';

    const subject = 'We got your request, ' + firstName + '! - ' + BUSINESS_NAME;
    const plainBody = buildConfirmationPlainText_(firstName);
    const htmlBody = buildConfirmationHtml_(firstName);

    try {
      GmailApp.sendEmail(email, subject, plainBody, {
        name: FROM_NAME,
        htmlBody: htmlBody
      });
      const sentAt = new Date();
      sheet.getRange(rowNum, cols.confirmation + 1).setValue(sentAt);
      // Record it immediately so a duplicate row later in this same scan is
      // caught too. Both rows of the 2026-10-12 pair arrived unsent together,
      // so without this the second one still goes out.
      lastConfirmed[addr] = sentAt;
    } catch (err) {
      console.error('Failed to send confirmation for row ' + rowNum + ': ' + err);
    }
  });
}

function createTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'sendNewClientConfirmations') {
      ScriptApp.deleteTrigger(t);
    }
  });
  ScriptApp.newTrigger('sendNewClientConfirmations')
    .timeBased()
    .everyMinutes(10)
    .create();
}
