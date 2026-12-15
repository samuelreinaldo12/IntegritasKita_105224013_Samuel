import Link from "next/link";
import { FormDaftar } from "./form-daftar";

export default function HalamanDaftar() {
  return (
    <main>
      <h1>Daftar</h1>
      <FormDaftar />
      <p>
        Sudah punya akun? <Link href="/masuk">Masuk</Link>
      </p>
    </main>
  );
}
