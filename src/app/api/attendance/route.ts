import { attendanceMode, fetchAttendees, setAttended } from "@/lib/sheet";

export async function GET() {
  const result = await fetchAttendees();
  if (!result.ok) {
    return Response.json({ ok: false, error: result.error }, { status: 502 });
  }
  return Response.json(
    { ok: true, mode: attendanceMode, attendees: result.attendees },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(request: Request) {
  if (attendanceMode !== "sheet") {
    return Response.json(
      { ok: false, error: "Penulisan ke sheet belum diaktifkan" },
      { status: 501 }
    );
  }
  let body: { name?: unknown; present?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Body harus JSON" }, { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (!name || name.length > 120) {
    return Response.json({ ok: false, error: "Nama tidak valid" }, { status: 400 });
  }
  const result = await setAttended(name, body.present === true);
  if (!result.ok) {
    return Response.json({ ok: false, error: result.error }, { status: result.status });
  }
  return Response.json({ ok: true, name: result.name, present: result.present });
}
