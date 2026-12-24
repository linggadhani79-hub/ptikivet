import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import { NAV } from "./src/lib/site-nav";

/** Alamat publik situs, dipakai untuk sitemap.xml. */
const SITE_URL = "https://informatika.unisvet.ac.id";

const halamanMenu = NAV.flatMap((group) => [group.to, ...(group.children ?? []).map((c) => c.to)]);
const pages = [
  ...[...new Set(["/", ...halamanMenu])].map((path) => ({ path })),
  ...["/admin/login", "/admin/dashboard"].map((path) => ({ path, sitemap: { exclude: true } })),
];

/**
 * Situs statis penuh: semua halaman dirender jadi HTML saat build ke `dist/client`, lalu
 * dilayani Cloudflare sebagai berkas biasa. Tidak ada kode server yang berjalan saat situs
 * dikunjungi, jadi jangan menambah server function atau rute server.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  if (
    env["VITE_DATABASE_AKTIF"] === "true" &&
    !(env["VITE_SUPABASE_URL"] && env["VITE_SUPABASE_PUBLISHABLE_KEY"])
  ) {
    throw new Error(
      "VITE_DATABASE_AKTIF=true, tapi VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY kosong.",
    );
  }

  return {
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
      dedupe: ["react", "react-dom", "@tanstack/react-query"],
    },
    // Bukan "assets": alamat lama sempat dikirim dengan cache 1 tahun, termasuk jawaban 404-nya.
    build: { assetsDir: "_app" },
    // Model 3D kartu dosen diperlakukan sebagai aset, bukan kode.
    assetsInclude: ["**/*.glb"],
    server: { host: "::", port: 8080 },
    // Dipakai prerender saat build; tidak semua mesin build mendukung IPv6 ("::").
    preview: { host: "127.0.0.1" },
    plugins: [
      tailwindcss(),
      tanstackStart({
        pages,
        // Kerangka kosong `_shell.html` untuk detail berita (lihat public/_redirects).
        // maskPath: rute contoh yang ada, tapi bukan "/" supaya index.html tetap dibuat.
        spa: { enabled: true, maskPath: "/informasi/berita/_" },
        prerender: {
          enabled: true,
          autoStaticPathsDiscovery: false,
          crawlLinks: false,
          // "/profil/tentang" -> profil/tentang.html, tanpa redirect ke URL ber-slash akhir.
          autoSubfolderIndex: false,
        },
        sitemap: { enabled: true, host: SITE_URL },
      }),
      viteReact(),
    ],
  };
});
