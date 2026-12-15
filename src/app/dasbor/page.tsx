import { daftarItemMilik } from "../../../lib/layanan/item";
import { sesiWajib } from "../../../lib/dal";
import { buatItem } from "./actions";
import { FormHapusItem } from "./form-hapus-item";

export const instant = false;

export default async function HalamanDasbor() {
  const pengguna = await sesiWajib();
  const items = await daftarItemMilik(pengguna);

  return (
    <main>
      <h1>Dasbor</h1>
      <form action={buatItem}>
        <button type="submit">Tambah item</button>
      </form>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
            Item #{item.id}
            <FormHapusItem id={item.id} />
          </li>
        ))}
      </ul>
    </main>
  );
}
