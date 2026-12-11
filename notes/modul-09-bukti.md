# Bukti Modul 9 — Bagian 1

Perintah yang digunakan untuk menjalankan endpoint:

```powershell
npx next dev src --webpack --hostname 127.0.0.1 --port 3000
```

## Respons berhasil

Permintaan:

```powershell
curl.exe -sS -i --max-time 10 http://127.0.0.1:3000/api/v1/cuaca
```

Keluaran:

```http
HTTP/1.1 200 OK
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
cache-control: no-store
content-type: application/json
Date: Fri, 11 Dec 2026 06:30:49 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"suhuC":33.8,"waktu":"2026-12-11T13:30"}
```

## Respons layanan tidak tersedia

Dengan `CUACA_API_URL=https://api.open-meteo.invalid/v1/forecast` sementara pada `.env.local`:

```http
HTTP/1.1 503 Service Unavailable
Vary: rsc, next-router-state-tree, next-router-prefetch, next-router-segment-prefetch, Accept-Encoding
content-type: application/problem+json
Date: Fri, 11 Dec 2026 06:28:18 GMT
Connection: keep-alive
Keep-Alive: timeout=5
Transfer-Encoding: chunked

{"type":"about:blank","title":"Service Unavailable","status":503,"detail":"Layanan cuaca belum dapat dihubungi. Coba lagi beberapa saat."}
```

Log server: `cuaca: gagal TypeError`.

URL pada `.env.local` telah dikembalikan ke `https://api.open-meteo.com/v1/forecast`; endpoint kembali membalas 200.
