"use client";

import { useMemo, useState } from "react";
import type { SheetAttendee } from "@/lib/sheet";
import { clearTicks, setTick, useTicks } from "@/lib/attendanceStore";

type Props = {
  attendees: SheetAttendee[];
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function csvCell(v: string) {
  return /[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

export default function AttendanceChecklist({ attendees }: Props) {
  const ticks = useTicks();
  const [query, setQuery] = useState("");
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [copied, setCopied] = useState(false);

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
    return rows.filter(
      (r) => r.name.toLowerCase().includes(q) && (!onlyMissing || !r.present)
    );
  }, [rows, q, onlyMissing]);

  function toggle(name: string, present: boolean) {
    setTick(name, present);
  }

  function downloadCsv() {
    const lines = ["Nama,Is_Attend"];
    for (const r of rows) {
      lines.push(`${csvCell(r.name)},${r.present ? "TRUE" : ""}`);
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `daftar-hadir-gy26-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copyPresent() {
    const names = rows.filter((r) => r.present).map((r) => r.name);
    try {
      await navigator.clipboard.writeText(names.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard blocked; the CSV download still works
    }
  }

  function reset() {
    if (!window.confirm("Hapus semua centang kehadiran di perangkat ini?")) return;
    clearTicks();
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
        <label className="attendance-filter">
          <input
            type="checkbox"
            checked={onlyMissing}
            onChange={(e) => setOnlyMissing(e.target.checked)}
          />
          Belum hadir
        </label>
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
        <div className="attendance-actions">
          <button type="button" className="attendance-link" onClick={copyPresent}>
            {copied ? "Tersalin ✓" : "Salin yang hadir"}
          </button>
          <button type="button" className="attendance-link" onClick={downloadCsv}>
            Unduh CSV
          </button>
          <button type="button" className="attendance-link danger" onClick={reset}>
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}
