"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { boleh } from "../../../lib/otorisasi";
import { buatItemMilik, hapusItemMilik } from "../../../lib/layanan/item";
import { ambilSesi } from "../../../lib/dal";

const SkemaBuatItem = z.object({});
const SkemaIdItem = z.coerce.number().int().min(1).max(2_147_483_647);

type StatusHapusItem = {
  error: string | null;
  success: string | null;
};

export async function buatItem(formData: FormData): Promise<void> {
  const pengguna = await ambilSesi();
  if (!pengguna) {
    redirect("/masuk");
  }
  if (!boleh(pengguna, "item:buat")) {
    throw new Error("Anda tidak memiliki izin untuk membuat item.");
  }

  const parsed = SkemaBuatItem.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    throw new Error("Data item tidak valid.");
  }

  await buatItemMilik(pengguna, parsed.data);
  revalidatePath("/dasbor");
}

export async function hapusItem(
  _state: StatusHapusItem,
  formData: FormData,
): Promise<StatusHapusItem> {
  const pengguna = await ambilSesi();
  if (!pengguna) {
    redirect("/masuk");
  }

  const parsedId = SkemaIdItem.safeParse(formData.get("id"));
  if (!parsedId.success) {
    return { error: "ID item tidak valid.", success: null };
  }

  const berhasil = await hapusItemMilik(pengguna, parsedId.data);
  if (!berhasil) {
    return { error: "Item tidak ditemukan.", success: null };
  }

  revalidatePath("/dasbor");
  return { error: null, success: "Item berhasil dihapus." };
}
