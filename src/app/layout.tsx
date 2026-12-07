import type { Metadata, Viewport } from "next";
import { Dancing_Script, Poppins } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: "Griya Yoga 26 Tegal",
  description:
    "Kelas yoga reguler, private, semi-private, dan corporate. Lihat jadwal mingguan dan booking langsung.",
  icons: { icon: "/logo.png" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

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

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`h-full antialiased ${poppins.variable} ${dancing.variable}`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
