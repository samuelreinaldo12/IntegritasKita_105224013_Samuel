"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "../../../lib/auth";

const SkemaDaftar = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
});

const SkemaMasuk = SkemaDaftar.pick({
  email: true,
  password: true,
});

export type StatusFormAuth = {
  error: string | null;
};

const PESAN_MASUK_GAGAL = "Email atau kata sandi salah.";

export async function daftar(
  _state: StatusFormAuth,
  formData: FormData,
): Promise<StatusFormAuth> {
  const parsed = SkemaDaftar.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: "Nama, email, atau kata sandi tidak valid." };
  }

  try {
    await auth.api.signUpEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return {
        error: "Pendaftaran gagal. Periksa data dan coba lagi.",
      };
    }
    throw error;
  }

  redirect("/dasbor");
}

export async function masuk(
  _state: StatusFormAuth,
  formData: FormData,
): Promise<StatusFormAuth> {
  const parsed = SkemaMasuk.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: PESAN_MASUK_GAGAL };
  }

  try {
    await auth.api.signInEmail({
      body: parsed.data,
      headers: await headers(),
    });
  } catch (error) {
    if (isAPIError(error)) {
      return { error: PESAN_MASUK_GAGAL };
    }
    throw error;
  }

  redirect("/dasbor");
}

export async function keluar(): Promise<never> {
  await auth.api.signOut({ headers: await headers() });
  redirect("/masuk");
}
