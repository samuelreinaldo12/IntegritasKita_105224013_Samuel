import { Suspense } from "react";
import { KartuCuaca } from "../../components/KartuCuaca";
import { daftarLaporanPublik } from "../../../lib/layanan/laporan";
import styles from "./katalog.module.css";

export default async function KatalogPage() {
  const { items, diambilPada } = await daftarLaporanPublik();
  const waktu = new Date(diambilPada).toLocaleTimeString("id-ID", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  return (
    <main className={styles.main}>
      <h1 className={styles.title}>Katalog Laporan</h1>
      <p className={styles.description}>
        Daftar laporan yang tercatat pada IntegritasKita.
      </p>
      <p className={styles.timestamp}>Data diambil pukul {waktu} WIB</p>
      <Suspense fallback={<p>Memuat suhu kampus…</p>}>
        <KartuCuaca />
      </Suspense>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>ID</th>
              <th>Judul</th>
              <th>Lokasi</th>
              <th>Status</th>
              <th>Kategori ID</th>
            </tr>
          </thead>
          <tbody>
            {items.map((laporan) => (
              <tr key={laporan.id}>
                <td>{laporan.id}</td>
                <td>{laporan.judul}</td>
                <td>{laporan.lokasi}</td>
                <td>{laporan.status}</td>
                <td>{laporan.kategoriId}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <p className={styles.empty}>Belum ada laporan.</p>
        )}
      </div>
    </main>
  );
}
