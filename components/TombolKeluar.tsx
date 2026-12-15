import { keluar } from "../src/app/(auth)/actions";

export function TombolKeluar() {
  return (
    <form action={keluar}>
      <button type="submit">Keluar</button>
    </form>
  );
}
