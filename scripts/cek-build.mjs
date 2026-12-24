// Dijalankan setelah `vite build`: gagalkan build daripada men-deploy situs yang rusak.
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";

const root = new URL("../", import.meta.url);
const ada = (file) => existsSync(new URL(`dist/client/${file}`, root));

// Setiap halaman di src/content harus punya HTML; yang luput berarti belum ada di menu.
const halaman = readdirSync(new URL("src/content/", root)).flatMap((file) => {
  const isi = readFileSync(new URL(`src/content/${file}`, root), "utf8");
  return [...isi.matchAll(/^ {2}"\/([a-z0-9/-]+)": \{/gm)].map((m) => `${m[1]}.html`);
});
const wajib = ["index.html", "404.html", "_shell.html", "sitemap.xml", "admin/login.html"];

const hilang = [...wajib, ...halaman].filter((file) => !ada(file));
if (halaman.length === 0 || hilang.length > 0) {
  console.error(`Build dibatalkan, berkas tidak ada: ${hilang.join(", ") || "semua halaman"}`);
  process.exit(1);
}

const beranda = readFileSync(new URL("dist/client/index.html", root), "utf8");
const skrip = [...beranda.matchAll(/\/(_app\/[\w.-]+\.js)/g)].map((m) => m[1]);
if (skrip.length === 0) {
  console.error("Build dibatalkan: tidak ada skrip di beranda.");
  process.exit(1);
}
// Skrip yang dimuat setiap pengunjung tidak boleh membawa pustaka database.
for (const file of skrip) {
  if (readFileSync(new URL(`dist/client/${file}`, root), "utf8").includes("GoTrueClient")) {
    console.error(`Build dibatalkan: pustaka Supabase ikut di ${file}. Pakai import() dinamis.`);
    process.exit(1);
  }
}

// Sisa konfigurasi build lama (Nitro) akan membuat wrangler men-deploy hasil yang salah.
rmSync(new URL(".wrangler/deploy", root), { recursive: true, force: true });
rmSync(new URL("dist/client/pages.json", root), { force: true });
console.log(`Situs statis siap: ${halaman.length + 1} halaman.`);
