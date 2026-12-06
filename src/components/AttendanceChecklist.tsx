"use client";

import { useMemo, useState } from "react";
import type { SheetAttendee } from "@/lib/sheet";
import { setTick, useTicks } from "@/lib/attendanceStore";

type Props = {
  attendees: SheetAttendee[];
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AttendanceChecklist({ attendees }: Props) {
  const ticks = useTicks();
  const [query, setQuery] = useState("");

  const rows = useMemo(
    () =>
      attendees.map((a) => {
        const tickedAt = ticks[a.name] ?? null;
        return {
          ...a,
          present: Boolean(tickedAt) || a.attendedInSheet,
          tickedAt,
        };
      }),
    [attendees, ticks]
  );

  const presentCount = rows.filter((r) => r.present).length;

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!q) return [];
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, q]);

  function toggle(name: string, present: boolean) {
    setTick(name, present);
  }




  return (
    <section className="attendance" aria-labelledby="attendance-title">
      <div className="attendance-head">
        <div>
          <h2 id="attendance-title" className="attendance-title">
            Daftar Hadir
          </h2>
        </div>
        <div className="attendance-count" aria-live="polite">
          <strong>{presentCount}</strong>
          <span>/ {rows.length} hadir</span>
        </div>
      </div>

      <div className="attendance-tools">
        <input
          className="attendance-input"
          type="search"
          placeholder="Cari nama…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Cari nama"
          autoComplete="off"
        />
      </div>

      {!q ? (
        <p className="attendance-empty">
          Ketik nama di kotak pencarian untuk menampilkan daftar.
        </p>
      ) : visible.length === 0 ? (
        <p className="attendance-empty">
          {rows.length === 0
            ? "Belum ada nama di sheet."
            : "Tidak ada nama yang cocok."}
        </p>
      ) : (
        <ul className="attendance-list">
          {visible.map((r) => (
            <li
              key={r.name}
              className={`attendance-item${r.present ? " present" : ""}`}
            >
              <label className="attendance-check">
                <input
                  type="checkbox"
                  checked={r.present}
                  onChange={(e) => toggle(r.name, e.target.checked)}
                />
                <span className="attendance-box" aria-hidden="true" />
                <span className="attendance-name">{r.name}</span>
                {r.tickedAt ? (
                  <span className="attendance-time">{formatTime(r.tickedAt)}</span>
                ) : r.attendedInSheet ? (
                  <span className="attendance-time">dari sheet</span>
                ) : null}
              </label>
            </li>
          ))}
        </ul>
      )}

      <div className="attendance-foot">
        <span>Centang tersimpan di perangkat ini.</span>
      </div>
    </section>
  );
}
