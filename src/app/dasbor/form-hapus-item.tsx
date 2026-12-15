"use client";

import { useActionState } from "react";
import { hapusItem } from "./actions";

type Props = {
  id: number;
};

export function FormHapusItem({ id }: Props) {
  const [state, action, pending] = useActionState(hapusItem, {
    error: null,
    success: null,
  });

  return (
    <form action={action}>
      <input name="id" type="hidden" value={id} />
      <button disabled={pending} type="submit">
        {pending ? "Menghapus..." : "Hapus"}
      </button>
      {state.error && <p role="alert">{state.error}</p>}
      {state.success && <p role="status">{state.success}</p>}
    </form>
  );
}
