export type Peran = "PENGGUNA" | "ADMIN";

export type Pengguna = {
  id: string;
  peran: Peran;
};

export const IZIN: Readonly<Record<string, readonly Peran[]>> = {
  "item:buat": ["PENGGUNA", "ADMIN"],
  "item:kelola-semua": ["ADMIN"],
  "pengguna:lihat": ["ADMIN"],
  "pengguna:ubah-peran": ["ADMIN"],
};

export function boleh(p: Pengguna, izin: string): boolean {
  return IZIN[izin]?.includes(p.peran) ?? false;
}

export function cakupanItem(p: Pengguna): { pemilikId?: string } {
  return boleh(p, "item:kelola-semua") ? {} : { pemilikId: p.id };
}
