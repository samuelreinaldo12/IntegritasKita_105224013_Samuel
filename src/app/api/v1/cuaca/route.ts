import { ambilCuaca } from "../../../../../lib/eksternal/cuaca";
import { problemResponse } from "../../../../../lib/api/problem";

export async function GET() {
  const cuaca = await ambilCuaca();

  if (cuaca === null) {
    return problemResponse({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail:
        "Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat.",
    });
  }

  return Response.json(cuaca, {
    headers: { "Cache-Control": "no-store" },
  });
}
