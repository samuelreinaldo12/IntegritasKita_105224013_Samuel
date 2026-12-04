// lib/skema.ts
import { z } from "zod";

export const skemaPengaduan = z.object({
  kategori: z.string().min(1, "Silakan pilih kategori pengaduan terlebih dahulu"),
  lokasi: z.string().trim()
    .min(3, "Lokasi kejadian minimal harus 3 karakter")
    .max(100, "Lokasi maksimal 100 karakter"),
  judul: z.string().trim()
    .min(5, "Judul laporan minimal 5 karakter")
    .max(100, "Judul maksimal 100 karakter"),
  kronologi: z.string().trim()
    .min(15, "Kronologi kejadian minimal 15 karakter agar jelas")
    .max(500, "Kronologi maksimal 500 karakter"),
});

export type TipePengaduan = z.infer<typeof skemaPengaduan>;

const skemaIdIntPositif = z.number().int().min(1).max(2_147_483_647);
const skemaBilanganQuery = z
  .string()
  .regex(/^[1-9]\d*$/, "Harus berupa bilangan bulat positif")
  .transform(Number)
  .pipe(skemaIdIntPositif);
const skemaBatasQuery = z
  .string()
  .regex(/^[1-9]\d*$/, "Harus berupa bilangan bulat positif")
  .transform(Number)
  .pipe(skemaIdIntPositif.max(50, "Batas maksimal 50"));

export const skemaIdLaporan = z
  .string()
  .regex(/^[1-9]\d*$/, "ID harus berupa bilangan bulat positif")
  .transform(Number)
  .pipe(skemaIdIntPositif);

export const skemaApiLaporanPost = skemaPengaduan
  .omit({ kategori: true })
  .extend({ kategoriId: skemaIdIntPositif })
  .strict();

export const skemaApiLaporanPatch = skemaPengaduan
  .omit({ kategori: true })
  .partial()
  .extend({
    kategoriId: skemaIdIntPositif.optional(),
    status: z.string().trim().min(1).max(50).optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "PATCH harus memuat setidaknya satu field",
  });

export const skemaQueryLaporan = z
  .object({
    halaman: skemaBilanganQuery.default(1),
    batas: skemaBatasQuery.default(10),
    status: z.string().trim().min(1).optional(),
    kategoriId: skemaBilanganQuery.optional(),
  })
  .strict();

export type MasukanApiLaporanPost = z.infer<typeof skemaApiLaporanPost>;
export type MasukanApiLaporanPatch = z.infer<typeof skemaApiLaporanPatch>;
export type QueryLaporan = z.infer<typeof skemaQueryLaporan>;
