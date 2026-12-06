/**
 * Griyayoga26 attendance — Google Apps Script web app.
 *
 * Deploy this script bound to the Anniversary_GY26 spreadsheet
 * (Extensions → Apps Script), as a Web app that executes as you and is
 * accessible to "Anyone". Then put the web app URL and the SECRET below
 * into the gy26 project's .env.local (see README.md).
 *
 * GET  → JSON list of { name, attended } read live from the sheet
 * POST → body { secret, name, present } sets Is_Attend for that name
 */

var SHEET_NAME = "Sheet1";
var NAME_HEADER = "nama";
var ATTEND_HEADER = "is_attend";
var SECRET = "change-me"; // must match APPS_SCRIPT_SECRET in gy26/.env.local

function json_(payload, status) {
  var body = JSON.stringify(Object.assign({ status: status || 200 }, payload));
  return ContentService.createTextOutput(body).setMimeType(
    ContentService.MimeType.JSON
  );
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.getSheets()[0];
  return sh;
}

function columns_(sh) {
  var header = sh.getRange(1, 1, 1, Math.max(2, sh.getLastColumn())).getValues()[0];
  var nameCol = -1;
  var attendCol = -1;
  for (var i = 0; i < header.length; i++) {
    var h = String(header[i]).trim().toLowerCase();
    if (h === NAME_HEADER) nameCol = i + 1;
    if (h === ATTEND_HEADER) attendCol = i + 1;
  }
  if (nameCol < 0) nameCol = 1;
  if (attendCol < 0) {
    attendCol = nameCol + 1;
    sh.getRange(1, attendCol).setValue("Is_Attend");
  }
  return { nameCol: nameCol, attendCol: attendCol };
}

function normalize_(v) {
  return String(v || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function isTruthy_(v) {
  if (v === true) return true;
  var s = normalize_(v);
  return ["true", "yes", "ya", "y", "1", "✓", "✔", "hadir", "x"].indexOf(s) >= 0;
}

function readAll_() {
  var sh = sheet_();
  var cols = columns_(sh);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var names = sh.getRange(2, cols.nameCol, last - 1, 1).getValues();
  var attends = sh.getRange(2, cols.attendCol, last - 1, 1).getValues();
  var rows = [];
  for (var i = 0; i < names.length; i++) {
    var name = String(names[i][0] || "").trim().replace(/\s+/g, " ");
    if (!name) continue;
    rows.push({ name: name, attended: isTruthy_(attends[i][0]) });
  }
  return rows;
}

function doGet() {
  return json_({ ok: true, rows: readAll_() });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
  } catch (err) {
    return json_({ ok: false, error: "Invalid JSON" }, 400);
  }
  if (SECRET && body.secret !== SECRET) {
    return json_({ ok: false, error: "Unauthorized" }, 401);
  }
  var target = normalize_(body.name);
  if (!target) return json_({ ok: false, error: "Missing name" }, 400);
  var present = body.present === true;

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = sheet_();
    var cols = columns_(sh);
    var last = sh.getLastRow();
    var names = last >= 2 ? sh.getRange(2, cols.nameCol, last - 1, 1).getValues() : [];
    for (var i = 0; i < names.length; i++) {
      if (normalize_(names[i][0]) === target) {
        sh.getRange(i + 2, cols.attendCol).setValue(present ? true : "");
        SpreadsheetApp.flush();
        return json_({ ok: true, name: String(names[i][0]).trim(), present: present });
      }
    }
    return json_({ ok: false, error: "Name not found: " + body.name }, 404);
  } finally {
    lock.releaseLock();
  }
}
