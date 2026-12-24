// Dijalankan setelah `vite build`. Worker menjawab 404 untuk alamat yang tidak punya HTML
// statis, jadi halaman yang luput dari prerender akan hilang dari situs. Lebih baik build
// gagal di sini daripada men-deploy situs rusak.
import { existsSync, readdirSync } from "node:fs";

const root = new URL("../", import.meta.url);
const halaman = readdirSync(new URL("src/routes/", root))
  // Lewati __root, rute berparameter ($slug), dan rute server (sitemap[.]xml).
  .filter((file) => file.endsWith(".tsx") && !/^__|\$|\[/.test(file))
  .map((file) => file.replace(/\.tsx$/, "").replaceAll(".", "/"));

const hilang = [...halaman, "_shell"].filter(
  (path) => !existsSync(new URL(`.output/public/${path}.html`, root)),
);
if (hilang.length > 0) {
  console.error(`Build dibatalkan, halaman tanpa HTML statis: ${hilang.join(", ")}`);
  process.exit(1);
}
console.log(`${halaman.length} halaman statis lengkap.`);
