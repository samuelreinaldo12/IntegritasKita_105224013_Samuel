import type { ReactNode } from "react";
import Link from "next/link";
import { TombolKeluar } from "../../components/TombolKeluar";

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="id">
      <body>
        <header>
          <nav aria-label="Navigasi utama">
            <Link href="/masuk">Masuk</Link>
            <Link href="/daftar">Daftar</Link>
          </nav>
          <TombolKeluar />
        </header>
        {children}
      </body>
    </html>
  );
}
