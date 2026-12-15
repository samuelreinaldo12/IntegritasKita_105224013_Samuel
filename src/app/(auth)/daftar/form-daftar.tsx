"use client";

import { useActionState } from "react";
import { daftar } from "../actions";

export function FormDaftar() {
  const [state, action, pending] = useActionState(daftar, { error: null });

  return (
    <form action={action}>
      <label htmlFor="name">Nama</label>
      <input
        autoComplete="name"
        id="name"
        maxLength={100}
        name="name"
        required
        type="text"
      />

      <label htmlFor="email">Email</label>
      <input
        autoComplete="email"
        id="email"
        name="email"
        required
        type="email"
      />

      <label htmlFor="password">Kata sandi</label>
      <input
        autoComplete="new-password"
        id="password"
        maxLength={128}
        minLength={8}
        name="password"
        required
        type="password"
      />

      {state.error && <p role="alert">{state.error}</p>}
      <button disabled={pending} type="submit">
        {pending ? "Memproses..." : "Daftar"}
      </button>
    </form>
  );
}
