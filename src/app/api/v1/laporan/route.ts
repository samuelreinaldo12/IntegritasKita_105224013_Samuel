import { revalidateTag } from "next/cache";
import { prisma } from "../../../../../lib/prisma";
import {
  bacaJson,
  problemResponse,
  validasiProblem,
} from "../../../../../lib/api/problem";
import {
  skemaApiLaporanPost,
  skemaQueryLaporan,
} from "../../../../../lib/skema";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const query = skemaQueryLaporan.safeParse(
    Object.fromEntries(url.searchParams.entries()),
  );

  if (!query.success) {
    return problemResponse({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "Parameter query tidak valid.",
      instance: request.url,
      errors: query.error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    });
  }

  const where = {
    ...(query.data.status !== undefined
      ? { status: query.data.status }
      : {}),
    ...(query.data.kategoriId !== undefined
      ? { kategoriId: query.data.kategoriId }
      : {}),
  };

  const [data, total] = await prisma.$transaction([
    prisma.laporan.findMany({
      where,
      skip: (query.data.halaman - 1) * query.data.batas,
      take: query.data.batas,
      orderBy: { dibuatPada: "desc" },
    }),
    prisma.laporan.count({ where }),
  ]);

  return Response.json({
    data,
    meta: {
      halaman: query.data.halaman,
      batas: query.data.batas,
      total,
    },
  });
}

export async function POST(request: Request) {
  const body = await bacaJson(request);
  if (!body.success) {
    return body.response;
  }

  const parsedBody = skemaApiLaporanPost.safeParse(body.data);
  if (!parsedBody.success) {
    return validasiProblem(parsedBody.error, request.url);
  }

  const laporan = await prisma.laporan.create({
    data: parsedBody.data,
  });
  revalidateTag("laporan", "max");
  const location = new URL(
    `/api/v1/laporan/${laporan.id}`,
    request.url,
  ).toString();

  return Response.json(laporan, {
    status: 201,
    headers: { Location: location },
  });
}
