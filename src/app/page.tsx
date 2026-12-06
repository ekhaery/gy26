import { Dancing_Script, Poppins } from "next/font/google";
import AttendanceChecklist from "@/components/AttendanceChecklist";
import { attendanceMode, fetchAttendees } from "@/lib/sheet";
import "./landing.css";

export const dynamic = "force-dynamic";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-poppins",
});

const dancing = Dancing_Script({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-dancing",
});

export default async function LandingPage() {
  const sheet = await fetchAttendees();

  return (
    <div className={`landing ${poppins.variable} ${dancing.variable}`}>
      <header className="landing-container landing-header">
        <div className="landing-brand">
          <div className="landing-brand-avatar">
            <img src="/logo.png" alt="Logo Griya Yoga 26 Tegal" />
          </div>
          <p className="landing-brand-name">
            Griyayoga26 <span className="landing-brand-sub">6th Anniversary</span>
          </p>
        </div>
        <span className="landing-btn landing-btn-primary landing-btn-sm landing-label">
          Buku Tamu
        </span>
      </header>

      <main>
        <section className="landing-container landing-hero">
          <h1 className="landing-title">
            <span className="landing-title-script">Celebrate 6 years of</span>
            moving, breathing, and growing together.
          </h1>
          <p className="landing-event">
            <span>
              <span aria-hidden="true">📍 </span>Karlita Hotel, Tegal
            </span>
            <span className="landing-event-sep" aria-hidden="true">
              •
            </span>
            <time dateTime="2026-12-13">Minggu, 13 Desember 2026</time>
          </p>

          {sheet.ok ? (
            <AttendanceChecklist attendees={sheet.attendees} mode={attendanceMode} />
          ) : (
            <p className="attendance-error-box" role="alert">
              Daftar nama tidak bisa dimuat dari Google Sheet ({sheet.error}).
              Pastikan sheet dibagikan sebagai &ldquo;Anyone with the link&rdquo;, lalu muat ulang.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
