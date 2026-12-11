import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "../prisma";

export async function daftarLaporanPublik() {
  "use cache";

  cacheLife("hours");
  cacheTag("laporan");

  const items = await prisma.laporan.findMany({
    orderBy: { id: "asc" },
  });

  return {
    items,
    diambilPada: new Date().toISOString(),
  };
}
