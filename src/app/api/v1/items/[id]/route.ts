import { ambilSesi } from "../../../../../../lib/dal";
import { problemResponse, bacaId } from "../../../../../../lib/api/problem";
import { hapusItemMilik } from "../../../../../../lib/layanan/item";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function itemTidakDitemukan(request: Request): Response {
  return problemResponse({
    type: "about:blank",
    title: "Not Found",
    status: 404,
    detail: "Item tidak ditemukan.",
    instance: request.url,
  });
}

export async function DELETE(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  const pengguna = await ambilSesi();
  if (!pengguna) {
    return problemResponse({
      type: "about:blank",
      title: "Unauthorized",
      status: 401,
      detail: "Sesi autentikasi diperlukan.",
      instance: request.url,
    });
  }

  const { id } = await context.params;
  const parsedId = bacaId(id, request.url);
  if (parsedId.success === false) {
    return parsedId.response;
  }

  const berhasil = await hapusItemMilik(pengguna, parsedId.id);
  if (!berhasil) {
    return itemTidakDitemukan(request);
  }

  return new Response(null, { status: 204 });
}
