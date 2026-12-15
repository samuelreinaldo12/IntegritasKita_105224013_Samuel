import "server-only";

import { prisma } from "../prisma";
import type { Prisma } from "../../generated/prisma/client";
import type { Pengguna } from "../otorisasi";
import { cakupanItem } from "../otorisasi";

export function daftarItemMilik(p: Pengguna) {
  return prisma.item.findMany({
    where: cakupanItem(p),
  });
}

export async function hapusItemMilik(
  p: Pengguna,
  id: number,
): Promise<boolean> {
  const hasil = await prisma.item.deleteMany({
    where: { id, ...cakupanItem(p) },
  });
  return hasil.count > 0;
}

export type DataItemMilik = Omit<
  Prisma.ItemUncheckedCreateInput,
  "pemilikId"
>;

export function buatItemMilik(p: Pengguna, data: DataItemMilik) {
  return prisma.item.create({
    data: { ...data, pemilikId: p.id },
  });
}
