import "server-only";

const SHEET_ID =
  process.env.ATTENDANCE_SHEET_ID ?? "1-2tqhK8pJ-bNIGkEQfzIqWIWqpBgGIMqf9ZEbK1qC8c";
const SHEET_GID = process.env.ATTENDANCE_SHEET_GID ?? "0";
const SCRIPT_URL = process.env.APPS_SCRIPT_URL?.trim() || null;
const SCRIPT_SECRET = process.env.APPS_SCRIPT_SECRET ?? "";

export type SheetAttendee = {
  name: string;
  /** Is_Attend in the sheet, as last read. */
  attended: boolean;
};

/** "sheet": ticks are written to the sheet via Apps Script. "local": read-only sheet, ticks stay on the device. */
export type AttendanceMode = "sheet" | "local";

export const attendanceMode: AttendanceMode = SCRIPT_URL ? "sheet" : "local";

export type SheetResult =
  | { ok: true; attendees: SheetAttendee[] }
  | { ok: false; error: string };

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

function truthy(v: string | boolean | undefined) {
  if (v === true) return true;
  if (!v) return false;
  const s = String(v).trim().toLowerCase();
  return ["true", "yes", "ya", "y", "1", "✓", "✔", "hadir", "x"].includes(s);
}

function dedupe(list: SheetAttendee[]): SheetAttendee[] {
  const seen = new Set<string>();
  const out: SheetAttendee[] = [];
  for (const a of list) {
    const name = a.name.trim().replace(/\s+/g, " ");
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ name, attended: a.attended });
  }
  return out;
}

function errorMessage(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

/** Read-only path: the sheet's public CSV export (cached ~60s). */
async function fetchViaCsv(): Promise<SheetResult> {
  const url = `https://docs.google.com/spreadsheets/d/${SHEET_ID}/export?format=csv&gid=${SHEET_GID}`;
  try {
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) return { ok: false, error: `Google Sheets membalas ${res.status}` };
    const [header, ...body] = parseCsv(await res.text());
    const nameCol = Math.max(
      0,
      header?.findIndex((h) => h.trim().toLowerCase() === "nama") ?? 0
    );
    const attendCol =
      header?.findIndex((h) => h.trim().toLowerCase() === "is_attend") ?? -1;
    return {
      ok: true,
      attendees: dedupe(
        body.map((r) => ({
          name: r[nameCol] ?? "",
          attended: attendCol >= 0 ? truthy(r[attendCol]) : false,
        }))
      ),
    };
  } catch (e) {
    return { ok: false, error: errorMessage(e, "Gagal memuat Google Sheet") };
  }
}

/** Live path: the Apps Script web app (never cached). */
async function fetchViaScript(): Promise<SheetResult> {
  try {
    const res = await fetch(SCRIPT_URL!, { cache: "no-store", redirect: "follow" });
    if (!res.ok) return { ok: false, error: `Apps Script membalas ${res.status}` };
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      rows?: { name: string; attended: boolean }[];
    };
    if (!data.ok || !Array.isArray(data.rows)) {
      return { ok: false, error: data.error ?? "Respons Apps Script tidak valid" };
    }
    return {
      ok: true,
      attendees: dedupe(
        data.rows.map((r) => ({ name: r.name, attended: truthy(r.attended) }))
      ),
    };
  } catch (e) {
    return { ok: false, error: errorMessage(e, "Gagal menghubungi Apps Script") };
  }
}

export async function fetchAttendees(): Promise<SheetResult> {
  return SCRIPT_URL ? fetchViaScript() : fetchViaCsv();
}

export type SetAttendedResult =
  | { ok: true; name: string; present: boolean }
  | { ok: false; error: string; status: number };

/** Write Is_Attend for one name through the Apps Script web app. */
export async function setAttended(
  name: string,
  present: boolean
): Promise<SetAttendedResult> {
  if (!SCRIPT_URL) {
    return { ok: false, error: "APPS_SCRIPT_URL belum diatur", status: 501 };
  }
  try {
    const res = await fetch(SCRIPT_URL, {
      method: "POST",
      cache: "no-store",
      redirect: "follow",
      // text/plain keeps Apps Script from rejecting the request as a preflight
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ secret: SCRIPT_SECRET, name, present }),
    });
    const data = (await res.json().catch(() => null)) as {
      ok?: boolean;
      error?: string;
      status?: number;
      name?: string;
      present?: boolean;
    } | null;
    if (!res.ok || !data) {
      return { ok: false, error: `Apps Script membalas ${res.status}`, status: 502 };
    }
    if (!data.ok) {
      return {
        ok: false,
        error: data.error ?? "Gagal menyimpan ke sheet",
        status: data.status && data.status >= 400 ? data.status : 502,
      };
    }
    return { ok: true, name: data.name ?? name, present: data.present ?? present };
  } catch (e) {
    return { ok: false, error: errorMessage(e, "Gagal menghubungi Apps Script"), status: 502 };
  }
}
