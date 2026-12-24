# Deploy ke Cloudflare Workers

Situs ini (TanStack Start + Nitro) di-build menjadi **Cloudflare Worker**:
SSR & route server (mis. `/sitemap.xml`) berjalan di Worker, file statis
(`public/` dan `assets/`) dilayani oleh Workers Assets.

- Konfigurasi Worker: `wrangler.jsonc` (nama Worker: `ptikivet`)
- Preset build: `cloudflare_module` di `vite.config.ts`
- Hasil build: `.output/` (config deploy otomatis: `.output/server/wrangler.json`)
- Halaman publik di-prerender jadi HTML statis saat build, jadi dilayani tanpa
  menjalankan Worker. Detail berita & 404 dijawab Worker dengan kerangka statis
  `_shell.html` (tanpa render di server); hanya `/sitemap.xml` yang benar-benar diproses.
  Konten dari dashboard admin tetap langsung tampil (dimuat dari Supabase di browser).
- Komponen 3D (three.js dkk.) hanya boleh dipakai lewat
  `src/components/site/Lazy3D.tsx` supaya tidak ikut dimuat ke memori Worker.

## Variabel environment

Ada dua jenis variabel — keduanya wajib diisi:

| Variabel | Dipakai saat | Diisi di |
| --- | --- | --- |
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (dan `VITE_SUPABASE_PROJECT_ID`, `VITE_SUPABASE_ANON_KEY`) | **build** (di-inline ke bundle) | *Build variables* / file `.env` lokal |
| `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | **runtime** Worker (`process.env`) | *Variables and Secrets* Worker / `wrangler secret put` |

Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY` di
variabel berprefix `VITE_`.

## Opsi A — Deploy otomatis dari GitHub (disarankan)

1. Dashboard Cloudflare → **Workers & Pages** → **Create** → **Import a repository** → pilih repo ini.
2. Pengaturan build:
   - **Build command:** `npm run build`
   - **Deploy command:** `npx wrangler deploy`
   - **Root directory:** `/`
3. **Build variables:** isi semua `VITE_SUPABASE_*`.
4. Setelah Worker dibuat: **Settings → Variables and Secrets** → tambahkan
   `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (Text) dan
   `SUPABASE_SERVICE_ROLE_KEY` (Secret). Lalu deploy ulang.
5. (Opsional) **Settings → Domains & Routes** → hubungkan domain kustom.

Setiap push ke branch produksi akan otomatis build & deploy.

## Opsi B — Deploy manual dari komputer

```bash
npm ci
cp .env.example .env   # lalu isi nilainya
npx wrangler login
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_PUBLISHABLE_KEY
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npm run deploy
```

## Uji lokal dengan runtime Workers

```bash
npm run preview        # build lalu `wrangler dev` di http://localhost:8787
```

Variabel runtime untuk `wrangler dev` dibaca dari file `.dev.vars`
(format sama seperti `.env`, sudah di-ignore git).

## Supabase Auth

Di dashboard Supabase → **Authentication → URL Configuration**, tambahkan URL
Worker (`https://ptikivet.<akun>.workers.dev`) dan/atau domain
kustom ke *Site URL* / *Redirect URLs*.

## Keamanan

- Jalankan migrasi terbaru di `supabase/migrations/` (SQL Editor atau
  `supabase db push`). `20261224140000_lindungi_pesan_kontak.sql` membatasi form
  kontak: panjang isi, 5 pesan/jam per alamat IP, dan 100 pesan/jam total.
- **Authentication → Sign In / Providers**: matikan *Allow new users to sign up*;
  akun pengelola dibuat manual dari dashboard Supabase.
- Header keamanan (CSP dll.) diatur di `SECURITY_HEADERS` pada `vite.config.ts`.
  Kalau menambah iframe atau skrip dari domain lain, daftarkan domainnya di sana.
