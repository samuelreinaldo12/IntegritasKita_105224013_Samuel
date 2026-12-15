# Bukti Checkpoint 4

Pengujian lokal pada `2026-12-15`. Respons disalin dari `curl -i`; ID pengguna disamarkan dan tidak ada nilai cookie yang disimpan.

## GET `/api/v1/pengguna`

### Tanpa cookie

```http
HTTP/1.1 401 Unauthorized
content-type: application/problem+json

{"type":"about:blank","title":"Unauthorized","status":401,"detail":"Sesi autentikasi diperlukan.","instance":"http://localhost:3000/api/v1/pengguna"}
```

### Cookie sesi `PENGGUNA`

```http
HTTP/1.1 403 Forbidden
content-type: application/problem+json

{"type":"about:blank","title":"Forbidden","status":403,"detail":"Anda tidak memiliki izin untuk melihat pengguna.","instance":"http://localhost:3000/api/v1/pengguna"}
```

### Cookie sesi `ADMIN`

```http
HTTP/1.1 200 OK
content-type: application/json

[{"id":"<disamarkan>","name":"Pengguna A","email":"a@contoh.test","role":"PENGGUNA"},{"id":"<disamarkan>","name":"Admin Uji","email":"admin@contoh.test","role":"ADMIN"},{"id":"<disamarkan>","name":"Pengguna B","email":"b@contoh.test","role":"PENGGUNA"},{"id":"<disamarkan>","name":"Akun Injeksi","email":"injeksi@contoh.test","role":"PENGGUNA"}]
```

## Penghapusan Item

| Skenario | Hasil |
| --- | --- |
| `DELETE /api/v1/items/3` tanpa sesi | `401 Unauthorized` |
| `DELETE /api/v1/items/abc` dengan sesi | `400 Bad Request` |
| Pengguna B menghapus Item milik A | `404 Not Found`, `Item tidak ditemukan.` |
| Pengguna A menghapus Item miliknya | `204 No Content` |
| Pengguna B mengubah input tersembunyi ke ID Item A | Server Action menampilkan `Item tidak ditemukan.` |
