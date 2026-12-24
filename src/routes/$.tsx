import type { ComponentType } from "react";
import { createFileRoute, notFound } from "@tanstack/react-router";
import { BeritaList } from "@/components/site/BeritaList";
import { DokumenList } from "@/components/site/DokumenList";
import { GaleriDinamis } from "@/components/site/GaleriDinamis";
import { KontakForm } from "@/components/site/KontakForm";
import { SitePage, pageMeta } from "@/components/site/SitePage";
import { PAGES } from "@/content";

/**
 * Semua halaman isi memakai rute ini. Menambah halaman: tulis isinya di `src/content` dan
 * daftarkan di menu (`src/lib/site-nav.ts`). Bagian khusus di bawah isi didaftarkan di sini.
 */
const BAGIAN_KHUSUS: Record<string, ComponentType> = {
  "/kontak": KontakForm,
  "/informasi/berita": BeritaList,
  "/informasi/galeri": GaleriDinamis,
  "/informasi/dokumen": DokumenList,
  "/informasi/agenda": () => (
    <BeritaList
      kategori={["Agenda", "Event"]}
      heading="Agenda Kegiatan"
      emptyText="Belum ada agenda yang diterbitkan."
    />
  ),
  "/informasi/event": () => (
    <BeritaList
      kategori="Event"
      heading="Event Terbaru"
      emptyText="Belum ada event yang diterbitkan."
    />
  ),
  "/informasi/pengumuman": () => (
    <BeritaList
      kategori="Pengumuman"
      heading="Pengumuman Terbaru"
      emptyText="Belum ada pengumuman yang diterbitkan."
    />
  ),
};

const toPath = (splat: string | undefined) => `/${(splat ?? "").replace(/\/+$/, "")}`;

export const Route = createFileRoute("/$")({
  beforeLoad: ({ params }) => {
    if (!Object.hasOwn(PAGES, toPath(params._splat))) throw notFound();
  },
  head: ({ params }) => pageMeta(toPath(params._splat)),
  component: HalamanIsi,
});

function HalamanIsi() {
  const path = toPath(Route.useParams()._splat);
  const Bagian = BAGIAN_KHUSUS[path];
  // key: pindah halaman = komponen baru, supaya filter & animasi tidak terbawa.
  return (
    <SitePage key={path} path={path}>
      {Bagian ? <Bagian /> : null}
    </SitePage>
  );
}
