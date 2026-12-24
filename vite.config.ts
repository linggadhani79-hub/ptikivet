import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { SECURITY_HEADERS } from "./src/lib/security-headers";

/**
 * Server preview yang dipakai TanStack Start selama prerender: memanggil handler SSR
 * hasil build langsung di proses ini. Preview bawaan Nitro menjalankan `wrangler dev`,
 * yang lebih lambat dan prosesnya (workerd, ratusan MB) tertinggal setelah build selesai.
 */
function prerenderServer(): Plugin {
  return {
    name: "prerender-server",
    async configurePreviewServer(server) {
      const entry = new URL("./.output/server/_ssr/ssr.mjs", import.meta.url).href;
      const { default: handler } = (await import(entry)) as {
        default: { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };
      };
      server.middlewares.use(async (req, res, next) => {
        try {
          const request = new Request(new URL(req.url ?? "/", "http://localhost"), {
            // Menandai permintaan "shell" (lihat opsi `spa` di bawah).
            headers: req.headers as Record<string, string>,
          });
          const response = await handler.fetch(request, {}, {});
          res.writeHead(response.status, Object.fromEntries(response.headers));
          res.end(Buffer.from(await response.arrayBuffer()));
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

export default defineConfig(({ command, mode, isPreview }) => {
  // Semua variabel VITE_* (dari .env lokal atau Variables di
  // Cloudflare build) di-inline saat build — ke bundle browser sekaligus bundle server
  // SSR, supaya client Supabase di kedua sisi memakai nilai yang sama.
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const define = Object.fromEntries(
    Object.entries(env).map(([key, value]) => [`import.meta.env.${key}`, JSON.stringify(value)]),
  );

  return {
    define,
    css: { transformer: "lightningcss" },
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },
    optimizeDeps: {
      include: ["react", "react-dom", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime"],
    },
    // Perlu supaya Vite mengenali card.glb (model 3D komponen Lanyard) sebagai aset,
    // bukan dicoba di-parse sebagai kode.
    assetsInclude: ["**/*.glb"],
    server: { host: "::", port: 8080 },
    // Dipakai prerender saat build; tidak semua mesin build mendukung IPv6 ("::").
    preview: { host: "127.0.0.1" },
    plugins: [
      tailwindcss(),
      tanstackStart({
        importProtection: {
          behavior: "error",
          client: { files: ["**/server/**"], specifiers: ["server-only"] },
        },
        // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
        // nitro/vite builds from this
        server: { entry: "server" },
        // Halaman publik tidak mengambil data di server (konten dari Supabase dimuat di
        // browser), jadi HTML-nya selalu sama untuk semua pengunjung. Dibuat statis saat
        // build supaya dilayani langsung oleh Workers Assets tanpa menjalankan Worker.
        // Kerangka kosong `_shell.html`, dikirim src/server.ts untuk detail berita & 404.
        // maskPath: rute contoh yang ada, tapi bukan "/" — kalau "/", index.html beranda tidak ikut dibuat.
        spa: { enabled: true, maskPath: "/informasi/berita/_" },
        prerender: {
          enabled: true,
          crawlLinks: false,
          // "/profil/tentang" -> profil/tentang.html, tanpa redirect ke URL ber-slash akhir.
          autoSubfolderIndex: false,
          filter: ({ path }) => path !== "/sitemap.xml",
        },
      }),
      // Hanya saat build: bungkus aplikasi jadi Cloudflare Worker (.output/) —
      // aset statis dilayani Workers Assets, SSR & route server (mis. sitemap.xml)
      // dijalankan di Worker. Konfigurasi Worker ada di wrangler.jsonc.
      command === "build" &&
        nitro({
          preset: "cloudflare_module",
          cloudflare: { deployConfig: true, nodeCompat: true },
          routeRules: { "/**": { headers: SECURITY_HEADERS } },
        }),
      isPreview && prerenderServer(),
      viteReact(),
    ],
  };
});
