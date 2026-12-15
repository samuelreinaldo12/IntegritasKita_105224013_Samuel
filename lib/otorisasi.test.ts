import { describe, expect, it } from "vitest";
import { boleh, cakupanItem, type Pengguna } from "./otorisasi";

describe("otorisasi item", () => {
  const pengguna: Pengguna = { id: "pengguna-1", peran: "PENGGUNA" };
  const admin: Pengguna = { id: "admin-1", peran: "ADMIN" };

  it("uses deny-by-default access permissions", () => {
    expect(boleh(pengguna, "item:buat")).toBe(true);
    expect(boleh(pengguna, "item:kelola-semua")).toBe(false);
    expect(boleh(admin, "item:kelola-semua")).toBe(true);
    expect(boleh(admin, "izin:tidak-dikenal")).toBe(false);
  });

  it("limits regular users to owned items and allows admins global scope", () => {
    expect(cakupanItem(pengguna)).toEqual({ pemilikId: "pengguna-1" });
    expect(cakupanItem(admin)).toEqual({});
  });
});
