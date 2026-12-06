const SHEET_ID =
  process.env.ATTENDANCE_SHEET_ID ?? "1-2tqhK8pJ-bNIGkEQfzIqWIWqpBgGIMqf9ZEbK1qC8c";
const SHEET_GID = process.env.ATTENDANCE_SHEET_GID ?? "0";

export const SHEET_URL = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/edit`;

export type SheetAttendee = {
  name: string;
  /** Value of the Is_Attend column in the sheet, if any. */
  attendedInSheet: boolean;
};

/** Minimal CSV parser: handles quoted fields with commas and doubled quotes. */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field.length || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function truthy(v: string | undefined) {
  if (!v) return false;
  const s = v.trim().toLowerCase();
  return ["true", "yes", "ya", "y", "1", "✓", "✔", "hadir", "x"].includes(s);
}

export type SheetResult =
  | { ok: true; attendees: SheetAttendee[]; fetchedAt: string }
  | { ok: false; error: string };

export async function fetchAttendees(): Promise<SheetResult> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GID}`;
  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) {
      return { ok: false, error: `Google Sheets membalas ${res.status}` };
    }
    const rows = parseCsv(await res.text());
    const [header, ...body] = rows;
    const nameCol = Math.max(
      0,
      header?.findIndex((h) => h.trim().toLowerCase() === "nama") ?? 0
    );
    const attendCol =
      header?.findIndex((h) => h.trim().toLowerCase() === "is_attend") ?? -1;

    const seen = new Set<string>();
    const attendees: SheetAttendee[] = [];
    for (const r of body) {
      const name = (r[nameCol] ?? "").trim().replace(/\s+/g, " ");
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      attendees.push({
        name,
        attendedInSheet: attendCol >= 0 ? truthy(r[attendCol]) : false,
      });
    }
    return { ok: true, attendees, fetchedAt: new Date().toISOString() };
  } catch (e) {
    return {
      ok: false,
      error: e instanceof Error ? e.message : "Gagal memuat Google Sheet",
    };
  }
}
