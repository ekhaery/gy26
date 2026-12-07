"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { AttendanceMode, SheetAttendee } from "@/lib/sheet";
import { setTick, useTicks } from "@/lib/attendanceStore";

type Props = {
  attendees: SheetAttendee[];
  mode: AttendanceMode;
};

const SYNC_INTERVAL_MS = 15000;
const ADMIN_PASSWORD = "gy26";

export default function AttendanceChecklist({
  attendees: initial,
  mode,
}: Props) {
  const localTicks = useTicks();
  const [attendees, setAttendees] = useState(initial);
  const [query, setQuery] = useState("");
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [thanksName, setThanksName] = useState<string | null>(null);
  const [guestTab, setGuestTab] = useState<"hadir" | "belum">("hadir");
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [syncedAt, setSyncedAt] = useState<Date | null>(null);
  const [confirmName, setConfirmName] = useState<string | null>(null);
  const [uncheckName, setUncheckName] = useState<string | null>(null);
  const [adminPassword, setAdminPassword] = useState("");
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const pendingRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  const sheetMode = mode === "sheet";

  // In sheet mode, pull the latest Is_Attend values so every device agrees.
  const refresh = useCallback(async () => {
    if (!sheetMode) return;
    try {
      const res = await fetch("/api/attendance", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) return;
      setAttendees((prev) => {
        const incoming = data.attendees as SheetAttendee[];
        // Keep optimistic values for names with a write still in flight.
        return incoming.map((a) =>
          pendingRef.current.has(a.name)
            ? {
                ...a,
                attended:
                  prev.find((p) => p.name === a.name)?.attended ?? a.attended,
              }
            : a,
        );
      });
      setSyncedAt(new Date());
    } catch {
      // keep what we have; next poll will retry
    }
  }, [sheetMode]);

  useEffect(() => {
    if (!sheetMode) return;
    const id = setInterval(refresh, SYNC_INTERVAL_MS);
    const onFocus = () => refresh();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    return () => {
      clearInterval(id);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
    };
  }, [sheetMode, refresh]);

  const rows = useMemo(
    () =>
      attendees.map((a) => ({
        ...a,
        present: sheetMode
          ? a.attended
          : Boolean(localTicks[a.name]) || a.attended,
      })),
    [attendees, localTicks, sheetMode],
  );

  const presentCount = rows.filter((r) => r.present).length;

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (!q) return [];
    return rows.filter((r) => r.name.toLowerCase().includes(q));
  }, [rows, q]);
  const guestRows = useMemo(
    () => rows.filter((r) => (guestTab === "hadir" ? r.present : !r.present)),
    [rows, guestTab],
  );

  // Ticking asks for confirmation; unticking needs the admin password.
  function requestToggle(name: string, present: boolean) {
    if (present) {
      setConfirmName(name);
    } else {
      setAdminPassword("");
      setPasswordError(null);
      setUncheckName(name);
    }
  }

  function closeDialogs() {
    setGuestsOpen(false);
    setThanksName(null);
    setConfirmName(null);
    setUncheckName(null);
    setAdminPassword("");
    setPasswordError(null);
  }

  function submitUncheck(e: React.FormEvent) {
    e.preventDefault();
    if (!uncheckName) return;
    if (adminPassword.trim().toLowerCase() !== ADMIN_PASSWORD.toLowerCase()) {
      setPasswordError("Password salah.");
      return;
    }
    const name = uncheckName;
    closeDialogs();
    toggle(name, false);
  }

  useEffect(() => {
    if (!confirmName && !uncheckName && !guestsOpen && !thanksName) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeDialogs();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [confirmName, uncheckName, guestsOpen, thanksName]);

  async function toggle(name: string, present: boolean) {
    setError(null);
    if (!sheetMode) {
      setTick(name, present);
      if (present) setThanksName(name);
      return;
    }
    // Optimistic update, then write through to the sheet.
    setAttendees((prev) =>
      prev.map((a) => (a.name === name ? { ...a, attended: present } : a)),
    );
    setPending((prev) => new Set(prev).add(name));
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, present }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Gagal menyimpan (${res.status})`);
      }
      if (present) setThanksName(name);
    } catch (e) {
      // Revert and tell the user.
      setAttendees((prev) =>
        prev.map((a) => (a.name === name ? { ...a, attended: !present } : a)),
      );
      setError(
        `Gagal menyimpan "${name}" ke sheet: ${
          e instanceof Error ? e.message : "coba lagi"
        }`,
      );
    } finally {
      setPending((prev) => {
        const next = new Set(prev);
        next.delete(name);
        return next;
      });
    }
  }

  return (
    <div className="attendance-wrap">
      <div className="attendance-topbar">
        <button
          type="button"
          className="attendance-view-link"
          onClick={() => setGuestsOpen(true)}
          aria-haspopup="dialog"
        >
          <EyeIcon />
          lihat tamu
        </button>
      </div>
      <section className="attendance" aria-labelledby="attendance-title">
        <div className="attendance-head">
          <div>
            <h2 id="attendance-title" className="attendance-title">
              Selamat datang,
              <br />
              sobat Griyayoga!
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
            placeholder="Yuk, cari nama kamu disini"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari nama"
            autoComplete="off"
          />
        </div>

        {error && (
          <p className="attendance-error" role="alert">
            {error}
          </p>
        )}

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
            {visible.map((r) => {
              const busy = pending.has(r.name);
              return (
                <li
                  key={r.name}
                  className={`attendance-item${r.present ? " present" : ""}${busy ? " busy" : ""}`}
                >
                  <label className="attendance-check">
                    <input
                      type="checkbox"
                      checked={r.present}
                      disabled={busy}
                      onChange={(e) => requestToggle(r.name, e.target.checked)}
                    />
                    <span className="attendance-box" aria-hidden="true" />
                    <span className="attendance-name">{r.name}</span>
                    {busy && (
                      <span className="attendance-time">menyimpan…</span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>
        )}

        {thanksName &&
          createPortal(
            <div className="attendance-modal-backdrop" onClick={closeDialogs}>
              <div
                className="attendance-modal attendance-thanks"
                role="dialog"
                aria-modal="true"
                aria-labelledby="attendance-thanks-title"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="attendance-thanks-check" aria-hidden="true">
                  <svg
                    viewBox="0 0 24 24"
                    width="34"
                    height="34"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </svg>
                </div>
                <p
                  id="attendance-thanks-title"
                  className="attendance-modal-title"
                >
                  Thank you, for coming!
                  <br />
                  Your presence makes this moment more meaningful 🥰
                </p>
                <button
                  type="button"
                  className="attendance-modal-btn primary"
                  autoFocus
                  onClick={closeDialogs}
                >
                  yes! 🧘‍♀️
                </button>
              </div>
            </div>,
            document.body,
          )}

        {guestsOpen &&
          createPortal(
            <div className="attendance-modal-backdrop" onClick={closeDialogs}>
              <div
                className="attendance-modal attendance-guests"
                role="dialog"
                aria-modal="true"
                aria-labelledby="attendance-guests-title"
                onClick={(e) => e.stopPropagation()}
              >
                <h3
                  id="attendance-guests-title"
                  className="attendance-guests-title"
                >
                  Daftar Tamu
                </h3>
                <div className="attendance-pills" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    className="attendance-pill"
                    aria-selected={guestTab === "hadir"}
                    onClick={() => setGuestTab("hadir")}
                  >
                    Sudah hadir ({presentCount})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className="attendance-pill"
                    aria-selected={guestTab === "belum"}
                    onClick={() => setGuestTab("belum")}
                  >
                    Belum hadir ({rows.length - presentCount})
                  </button>
                </div>
                <div className="attendance-guests-body" role="tabpanel">
                  {guestRows.length === 0 ? (
                    <p className="attendance-guests-empty">
                      {guestTab === "hadir"
                        ? "Belum ada yang hadir."
                        : "Semua sudah hadir."}
                    </p>
                  ) : (
                    <ol className="attendance-guests-list">
                      {guestRows.map((r) => (
                        <li key={r.name}>{r.name}</li>
                      ))}
                    </ol>
                  )}
                </div>
                <button
                  type="button"
                  className="attendance-modal-btn"
                  onClick={closeDialogs}
                >
                  Tutup
                </button>
              </div>
            </div>,
            document.body,
          )}

        {confirmName &&
          createPortal(
            <div className="attendance-modal-backdrop" onClick={closeDialogs}>
              <div
                className="attendance-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="attendance-confirm-title"
                onClick={(e) => e.stopPropagation()}
              >
                <p
                  id="attendance-confirm-title"
                  className="attendance-modal-title"
                >
                  Apakah benar ini nama kamu:
                  <br />
                  <strong>{confirmName}</strong>?
                </p>
                <div className="attendance-modal-actions">
                  <button
                    type="button"
                    className="attendance-modal-btn primary"
                    autoFocus
                    onClick={() => {
                      const name = confirmName;
                      setConfirmName(null);
                      toggle(name, true);
                    }}
                  >
                    Ya, benar
                  </button>
                  <button
                    type="button"
                    className="attendance-modal-btn"
                    onClick={closeDialogs}
                  >
                    Bukan
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}

        {uncheckName &&
          createPortal(
            <div className="attendance-modal-backdrop" onClick={closeDialogs}>
              <form
                className="attendance-modal"
                role="dialog"
                aria-modal="true"
                aria-labelledby="attendance-uncheck-title"
                onClick={(e) => e.stopPropagation()}
                onSubmit={submitUncheck}
              >
                <p
                  id="attendance-uncheck-title"
                  className="attendance-modal-title"
                >
                  Ada alasan ingin membatalkan kehadiran? Sampaikan ke admin
                  terlebih dahulu, ya.
                </p>
                <label
                  className="attendance-modal-label"
                  htmlFor="attendance-admin-password"
                >
                  Password admin
                </label>
                <input
                  id="attendance-admin-password"
                  className="attendance-modal-input"
                  type="password"
                  autoComplete="off"
                  autoFocus
                  value={adminPassword}
                  onChange={(e) => {
                    setAdminPassword(e.target.value);
                    if (passwordError) setPasswordError(null);
                  }}
                  aria-invalid={passwordError ? true : undefined}
                  aria-describedby={
                    passwordError ? "attendance-password-error" : undefined
                  }
                />
                {passwordError && (
                  <p
                    id="attendance-password-error"
                    className="attendance-modal-error"
                    role="alert"
                  >
                    {passwordError}
                  </p>
                )}
                <div className="attendance-modal-actions">
                  <button
                    type="submit"
                    className="attendance-modal-btn primary"
                    disabled={!adminPassword}
                  >
                    Batalkan kehadiran
                  </button>
                  <button
                    type="button"
                    className="attendance-modal-btn"
                    onClick={closeDialogs}
                  >
                    Kembali
                  </button>
                </div>
              </form>
            </div>,
            document.body,
          )}

        <div className="attendance-foot">
          {sheetMode ? (
            <span>
              Data kehadiran telah tersimpan
              {syncedAt
                ? ` · Last update: ${syncedAt.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}`
                : ""}
              .
            </span>
          ) : (
            <span>Centang tersimpan di perangkat ini.</span>
          )}
        </div>
      </section>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg
      className="attendance-view-icon"
      viewBox="0 0 24 24"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}
