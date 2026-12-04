import { z } from "zod";
import { skemaIdLaporan } from "../skema";

type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  [extension: string]: unknown;
};

type HasilBacaJson =
  | { success: true; data: unknown }
  | { success: false; response: Response };

type HasilBacaId =
  | { success: true; id: number }
  | { success: false; response: Response };

export function problemResponse(problem: ProblemDetails): Response {
  return new Response(JSON.stringify(problem), {
    status: problem.status,
    headers: { "Content-Type": "application/problem+json" },
  });
}

export function jsonRusakProblem(instance?: string): Response {
  return problemResponse({
    type: "about:blank",
    title: "Bad Request",
    status: 400,
    detail: "Request body harus berisi JSON yang valid.",
    ...(instance ? { instance } : {}),
  });
}

export function validasiProblem(error: z.ZodError, instance?: string): Response {
  return problemResponse({
    type: "about:blank",
    title: "Unprocessable Content",
    status: 422,
    detail: "Satu atau lebih field tidak memenuhi aturan validasi.",
    errors: error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    })),
    ...(instance ? { instance } : {}),
  });
}

export async function bacaJson(request: Request): Promise<HasilBacaJson> {
  try {
    return { success: true, data: await request.json() };
  } catch (error) {
    if (error instanceof SyntaxError) {
      return { success: false, response: jsonRusakProblem(request.url) };
    }

    throw error;
  }
}

export function bacaId(value: string, instance?: string): HasilBacaId {
  const result = skemaIdLaporan.safeParse(value);
  if (!result.success) {
    return {
      success: false,
      response: problemResponse({
        type: "about:blank",
        title: "Bad Request",
        status: 400,
        detail: "ID harus berupa bilangan bulat positif yang valid.",
        ...(instance ? { instance } : {}),
      }),
    };
  }

  return { success: true, id: result.data };
}
