import { ambilCuaca } from "../../lib/eksternal/cuaca";
import styles from "./KartuCuaca.module.css";

export async function KartuCuaca() {
  const cuaca = await ambilCuaca();

  if (!cuaca) {
    return (
      <p className={styles.warning} role="status">
        Data suhu kampus belum tersedia. Katalog tetap dapat digunakan.
      </p>
    );
  }

  const waktu = cuaca.waktu.slice(11, 16);

  return (
    <p className={styles.card}>
      Suhu di sekitar kampus: {cuaca.suhuC} °C (data pukul {waktu} WIB, sumber
      {" "}Open-Meteo)
    </p>
  );
}
