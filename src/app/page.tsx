import Link from "next/link";
import { DM_Sans, Dancing_Script, Playfair_Display } from "next/font/google";
import "./landing.css";

const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL ?? "http://localhost:3000";

const dmSans = DM_Sans({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
  variable: "--font-dm-sans",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-playfair",
});

const dancing = Dancing_Script({
  subsets: ["latin"],
  weight: ["600"],
  variable: "--font-dancing",
});

const classes = [
  {
    icon: "🧘",
    title: "Regular Class",
    desc: "Kelas grup mingguan di studio partner. Cocok untuk pemula sampai yang sudah rutin berlatih.",
    note: "Booking per sesi atau pakai voucher",
  },
  {
    icon: "🌿",
    title: "Private Class",
    desc: "Sesi satu-satu yang disesuaikan dengan tujuan, kondisi tubuh, dan ritme kamu sendiri.",
    note: "Teacher datang ke lokasi kamu",
  },
  {
    icon: "🤝",
    title: "Semi-Private",
    desc: "Latihan bareng 2–5 orang: teman, pasangan, atau keluarga. Lebih intim, tetap seru.",
    note: "Jadwal fleksibel",
  },
  {
    icon: "🏢",
    title: "Corporate Yoga",
    desc: "Sesi yoga untuk tim di kantor. Bantu kurangi stres dan segarkan fokus di tengah hari kerja.",
    note: "Paket bulanan tersedia",
  },
];

const steps = [
  {
    title: "Pilih jadwal",
    desc: "Lihat jadwal mingguan, pilih lokasi studio dan jam yang pas.",
  },
  {
    title: "Isi data & booking",
    desc: "Masukkan nama dan nomor WhatsApp. Slot kamu langsung tercatat.",
  },
  {
    title: "Datang & berlatih",
    desc: "Konfirmasi dikirim lewat WhatsApp. Tinggal bawa matras dan semangat.",
  },
];

export default function LandingPage() {
  return (
    <div className={`landing ${dmSans.variable} ${playfair.variable} ${dancing.variable}`}>
      <header className="landing-container landing-header">
        <Link href="/" className="landing-brand">
          <div className="landing-brand-avatar">
            <img src="/logo.png" alt="Logo Griya Yoga 26 Tegal" />
          </div>
          <p className="landing-brand-name">
            <span>Yoga with</span>Emilia
          </p>
        </Link>
        <nav className="landing-nav" aria-label="Navigasi utama">
          <a href="#kelas">Kelas</a>
          <a href="#cara-booking">Cara Booking</a>
          <a href="#jadwal">Jadwal</a>
        </nav>
        <Link href={BOOKING_URL} className="landing-btn landing-btn-primary landing-btn-sm">
          Booking Sekarang
        </Link>
      </header>

      <main>
        <section className="landing-container landing-hero">
          <div>
            <span className="landing-eyebrow">Jadwal mingguan terbuka</span>
            <h1 className="landing-title">
              Tenangkan pikiran,
              <br />
              <em>kuatkan tubuh.</em>
            </h1>
            <p className="landing-lead">
              Kelas yoga reguler, private, semi-private, dan corporate bersama Emilia.
              Pilih jadwal yang pas, booking dalam satu menit, dan mulai berlatih
              dengan ritme yang sesuai untukmu.
            </p>
            <div className="landing-hero-actions">
              <Link href={BOOKING_URL} className="landing-btn landing-btn-primary">
                Lihat Jadwal &amp; Booking
              </Link>
              <a href="#kelas" className="landing-btn landing-btn-ghost">
                Jenis Kelas
              </a>
            </div>
            <div className="landing-stats">
              <div className="landing-stat">
                <strong>4</strong>
                <span>jenis kelas</span>
              </div>
              <div className="landing-stat">
                <strong>7 hari</strong>
                <span>jadwal setiap minggu</span>
              </div>
              <div className="landing-stat">
                <strong>1 menit</strong>
                <span>untuk booking</span>
              </div>
            </div>
          </div>

          <div className="landing-hero-visual" id="jadwal">
            <div className="landing-orb landing-orb-a" />
            <div className="landing-orb landing-orb-b" />
            <div className="landing-glass">
              <div className="landing-schedule-head">
                <h3>Minggu ini</h3>
                <span>Regular Class</span>
              </div>
              <div className="landing-slot">
                <div className="landing-slot-time">07.00</div>
                <div className="landing-slot-body">
                  <strong>Morning Flow</strong>
                  <span>Senin · Studio Fita</span>
                </div>
                <span className="landing-slot-tag">Sisa 3</span>
              </div>
              <div className="landing-slot">
                <div className="landing-slot-time">18.30</div>
                <div className="landing-slot-body">
                  <strong>Gentle Hatha</strong>
                  <span>Rabu · Studio Fita</span>
                </div>
                <span className="landing-slot-tag">Sisa 5</span>
              </div>
              <div className="landing-slot">
                <div className="landing-slot-time">09.00</div>
                <div className="landing-slot-body">
                  <strong>Weekend Stretch</strong>
                  <span>Sabtu · Studio Fita</span>
                </div>
                <span className="landing-slot-tag full">Penuh</span>
              </div>
            </div>
          </div>
        </section>

        <section className="landing-container landing-section" id="kelas">
          <div className="landing-section-head">
            <p className="landing-kicker">Jenis kelas</p>
            <h2 className="landing-h2">Pilih cara berlatih yang paling pas untukmu</h2>
            <p>
              Mulai dari kelas grup di studio sampai sesi private di rumah atau
              kantor. Semua bisa dibooking lewat halaman jadwal.
            </p>
          </div>
          <div className="landing-grid">
            {classes.map((c) => (
              <article key={c.title} className="landing-card">
                <div className="landing-card-icon" aria-hidden="true">
                  {c.icon}
                </div>
                <h3>{c.title}</h3>
                <p>{c.desc}</p>
                <span className="landing-price">{c.note}</span>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-container landing-section" id="cara-booking">
          <div className="landing-section-head">
            <p className="landing-kicker">Cara booking</p>
            <h2 className="landing-h2">Tiga langkah, tanpa ribet</h2>
          </div>
          <div className="landing-steps">
            {steps.map((s, i) => (
              <div key={s.title} className="landing-step">
                <div className="landing-step-num">{i + 1}</div>
                <div>
                  <strong>{s.title}</strong>
                  <p>{s.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="landing-container">
          <div className="landing-cta">
            <h2>Siap mulai minggu ini?</h2>
            <p>
              Slot kelas reguler terbatas setiap minggunya. Amankan tempatmu
              sekarang atau tanya jadwal private.
            </p>
            <Link href={BOOKING_URL} className="landing-btn landing-btn-primary">
              Lihat Jadwal &amp; Booking
            </Link>
          </div>
        </section>
      </main>

      <footer className="landing-container landing-footer">
        <span>© {new Date().getFullYear()} Yoga with Emilia</span>
        <span>
          <Link href={BOOKING_URL}>Jadwal &amp; Booking</Link>
        </span>
      </footer>
    </div>
  );
}
