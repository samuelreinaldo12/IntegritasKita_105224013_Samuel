import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { A, ADMIN, B, buatDataUji, prismaUji } from "../datauji";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));

import { ambilSesi } from "@/lib/dal";
import { DELETE } from "../../src/app/api/v1/items/[id]/route";
import { GET } from "../../src/app/api/v1/pengguna/route";

const deleteCases = [
  { name: "tanpa sesi", session: null, status: 401 },
  { name: "pengguna lain tidak dapat menghapus item A", session: B, status: 404 },
  { name: "pemilik A dapat menghapus itemnya", session: A, status: 204 },
  { name: "ADMIN dapat menghapus item A", session: ADMIN, status: 204 },
] as const;

const userListCases = [
  { name: "tanpa sesi", session: null, status: 401 },
  { name: "PENGGUNA tidak dapat melihat daftar pengguna", session: A, status: 403 },
  { name: "ADMIN dapat melihat daftar pengguna", session: ADMIN, status: 200 },
] as const;

describe("API akses item dan pengguna", () => {
  let itemAId: number;

  beforeEach(async () => {
    vi.clearAllMocks();
    const data = await buatDataUji();
    itemAId = data.itemA.id;
  });

  afterAll(async () => {
    await prismaUji.$disconnect();
  });

  it.each(deleteCases)("DELETE item: $name", async ({ session, status }) => {
    vi.mocked(ambilSesi).mockResolvedValue(session);

    const response = await DELETE(
      new Request(`http://localhost/api/v1/items/${itemAId}`, {
        method: "DELETE",
      }),
      { params: Promise.resolve({ id: String(itemAId) }) },
    );

    expect(response.status).toBe(status);
    if (status === 404) {
      expect(await response.json()).toMatchObject({
        status: 404,
        detail: "Item tidak ditemukan.",
      });
      await expect(prismaUji.item.count()).resolves.toBe(1);
    }
    if (status === 204) {
      await expect(prismaUji.item.count()).resolves.toBe(0);
    }
  });

  it.each(userListCases)("GET pengguna: $name", async ({ session, status }) => {
    vi.mocked(ambilSesi).mockResolvedValue(session);

    const response = await GET(new Request("http://localhost/api/v1/pengguna"));
    expect(response.status).toBe(status);

    if (status === 200) {
      const users = await response.json();
      expect(users).toHaveLength(3);
      expect(users).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: A.id,
            email: "a@contoh.test",
            role: "PENGGUNA",
          }),
          expect.objectContaining({
            id: ADMIN.id,
            email: "admin@contoh.test",
            role: "ADMIN",
          }),
        ]),
      );
      expect(Object.keys(users[0]).sort()).toEqual([
        "email",
        "id",
        "name",
        "role",
      ]);
    }
  });
});
