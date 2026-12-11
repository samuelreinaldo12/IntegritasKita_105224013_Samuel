"use client";

import { useEffect } from "react";

type KatalogErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export default function KatalogError({
  error,
  retry,
}: KatalogErrorProps) {
  useEffect(() => {
    console.error("galat katalog", error.digest);
  }, [error]);

  return (
    <main role="alert">
      <h1>Katalog gagal dimuat</h1>
      <p>Periksa koneksi Anda, lalu coba lagi.</p>
      <button type="button" onClick={() => retry()}>
        Coba lagi
      </button>
    </main>
  );
}
