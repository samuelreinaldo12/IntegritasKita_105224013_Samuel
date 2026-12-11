import { revalidateTag } from "next/cache";
import { prisma } from "../../../../../../lib/prisma";
import {
  bacaId,
  bacaJson,
  problemResponse,
  validasiProblem,
} from "../../../../../../lib/api/problem";
import { skemaApiLaporanPatch } from "../../../../../../lib/skema";

type RouteContext = {
  params: Promise<{ id: string }>;
};

async function bacaIdRute(request: Request, context: RouteContext) {
  const { id } = await context.params;
  return bacaId(id, request.url);
}

function laporanTidakDitemukan(request: Request) {
  return problemResponse({
    type: "about:blank",
    title: "Not Found",
    status: 404,
    detail: "Laporan tidak ditemukan.",
    instance: request.url,
  });
}

export async function GET(request: Request, context: RouteContext) {
  const resultId = await bacaIdRute(request, context);
  if (!resultId.success) {
    return resultId.response;
  }

  const laporan = await prisma.laporan.findUnique({
    where: { id: resultId.id },
  });
  if (!laporan) {
    return laporanTidakDitemukan(request);
  }

  return Response.json(laporan);
}

export async function PATCH(request: Request, context: RouteContext) {
  const resultId = await bacaIdRute(request, context);
  if (!resultId.success) {
    return resultId.response;
  }

  const body = await bacaJson(request);
  if (!body.success) {
    return body.response;
  }

  const parsedBody = skemaApiLaporanPatch.safeParse(body.data);
  if (!parsedBody.success) {
    return validasiProblem(parsedBody.error, request.url);
  }

  const existing = await prisma.laporan.findUnique({
    where: { id: resultId.id },
    select: { id: true },
  });
  if (!existing) {
    return laporanTidakDitemukan(request);
  }

  const laporan = await prisma.laporan.update({
    where: { id: resultId.id },
    data: parsedBody.data,
  });
  revalidateTag("laporan", "max");

  return Response.json(laporan);
}

export async function DELETE(request: Request, context: RouteContext) {
  const resultId = await bacaIdRute(request, context);
  if (!resultId.success) {
    return resultId.response;
  }

  const existing = await prisma.laporan.findUnique({
    where: { id: resultId.id },
    select: { id: true },
  });
  if (!existing) {
    return laporanTidakDitemukan(request);
  }

  await prisma.laporan.delete({
    where: { id: resultId.id },
  });
  revalidateTag("laporan", "max");

  return new Response(null, { status: 204 });
}
