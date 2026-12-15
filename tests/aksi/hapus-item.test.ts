import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { A, B, buatDataUji, prismaUji } from "../datauji";

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}));
vi.mock("next/navigation", () => ({
  redirect(path: string) {
    throw new Error(`NEXT_REDIRECT:${path}`);
  },
}));
vi.mock("@/lib/dal", () => ({
  ambilSesi: vi.fn(),
}));

import { revalidatePath } from "next/cache";
import { ambilSesi } from "@/lib/dal";
import { hapusItem } from "../../src/app/dasbor/actions";

const cases = [
  { name: "tanpa sesi", session: null, expectedError: null, redirects: true },
  {
    name: "pengguna B mencoba IDOR atas item A",
    session: B,
    expectedError: "Item tidak ditemukan.",
    redirects: false,
  },
  {
    name: "pemilik A menghapus itemnya",
    session: A,
    expectedError: null,
    redirects: false,
  },
] as const;

describe("Server Action hapusItem", () => {
  let itemAId: number;

  beforeEach(async () => {
    vi.clearAllMocks();
    const data = await buatDataUji();
    itemAId = data.itemA.id;
  });

  afterAll(async () => {
    await prismaUji.$disconnect();
  });

  it.each(cases)(
    "hapus item: $name",
    async ({ session, expectedError, redirects }) => {
      vi.mocked(ambilSesi).mockResolvedValue(session);
      const formData = new FormData();
      formData.set("id", String(itemAId));

      if (redirects) {
        await expect(
          hapusItem({ error: null, success: null }, formData),
        ).rejects.toThrow("NEXT_REDIRECT:/masuk");
        await expect(prismaUji.item.count()).resolves.toBe(1);
        return;
      }

      const result = await hapusItem(
        { error: null, success: null },
        formData,
      );
      expect(result.error).toBe(expectedError);

      const remaining = await prismaUji.item.count();
      expect(remaining).toBe(expectedError ? 1 : 0);
      if (!expectedError) {
        expect(revalidatePath).toHaveBeenCalledWith("/dasbor");
      }
    },
  );
});
