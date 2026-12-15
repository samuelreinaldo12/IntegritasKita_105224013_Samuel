import { ambilSesi } from "../../../../../lib/dal";
import { problemResponse } from "../../../../../lib/api/problem";
import { prisma } from "../../../../../lib/prisma";
import { boleh } from "../../../../../lib/otorisasi";

export async function GET(request: Request): Promise<Response> {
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

  if (!boleh(pengguna, "pengguna:lihat")) {
    return problemResponse({
      type: "about:blank",
      title: "Forbidden",
      status: 403,
      detail: "Anda tidak memiliki izin untuk melihat pengguna.",
      instance: request.url,
    });
  }

  const users = await prisma.user.findMany({
    select: { id: true, name: true, email: true, role: true },
    orderBy: { email: "asc" },
  });

  return Response.json(
    users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role === "ADMIN" ? "ADMIN" : "PENGGUNA",
    })),
  );
}
