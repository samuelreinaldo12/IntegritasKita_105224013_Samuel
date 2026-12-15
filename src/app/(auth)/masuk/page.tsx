import Link from "next/link";
import { FormMasuk } from "./form-masuk";

export default function HalamanMasuk() {
  return (
    <main>
      <h1>Masuk</h1>
      <FormMasuk />
      <p>
        Belum punya akun? <Link href="/daftar">Daftar</Link>
      </p>
    </main>
  );
}
