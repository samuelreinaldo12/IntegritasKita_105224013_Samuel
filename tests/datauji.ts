import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import type { Pengguna } from "../lib/otorisasi";

export const A: Pengguna = {
  id: "uji-pengguna-a",
  peran: "PENGGUNA",
};

export const B: Pengguna = {
  id: "uji-pengguna-b",
  peran: "PENGGUNA",
};

export const ADMIN: Pengguna = {
  id: "uji-admin",
  peran: "ADMIN",
};

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL belum diatur.");
}

export const prismaUji = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

export async function buatDataUji() {
  await prismaUji.verification.deleteMany({
    where: { identifier: { endsWith: "@contoh.test" } },
  });
  await prismaUji.user.deleteMany({
    where: { email: { endsWith: "@contoh.test" } },
  });

  await prismaUji.user.createMany({
    data: [
      {
        id: A.id,
        name: "Pengguna A",
        email: "a@contoh.test",
        role: A.peran,
      },
      {
        id: B.id,
        name: "Pengguna B",
        email: "b@contoh.test",
        role: B.peran,
      },
      {
        id: ADMIN.id,
        name: "Admin Uji",
        email: "admin@contoh.test",
        role: ADMIN.peran,
      },
    ],
  });

  const itemA = await prismaUji.item.create({
    data: { pemilikId: A.id },
  });

  return { A, B, ADMIN, itemA };
}
