"use client";

import { useActionState } from "react";
import { masuk } from "../actions";

export function FormMasuk() {
  const [state, action, pending] = useActionState(masuk, { error: null });

  return (
    <form action={action}>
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
        autoComplete="current-password"
        id="password"
        maxLength={128}
        minLength={8}
        name="password"
        required
        type="password"
      />

      {state.error && <p role="alert">{state.error}</p>}
      <button disabled={pending} type="submit">
        {pending ? "Memproses..." : "Masuk"}
      </button>
    </form>
  );
}
