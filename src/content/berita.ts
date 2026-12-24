import type { BeritaRingkas } from "@/data/berita";
import { INFORMASI_PAGES } from "./informasi";

export const KATEGORI_BERITA = ["Berita", "Kegiatan", "Pengumuman", "Event", "Agenda"] as const;

/** Halaman yang memuat daftar lengkap tiap kategori; dipakai saat berita tidak punya halaman detail. */
export const HALAMAN_KATEGORI: Record<string, string> = {
  Berita: "/informasi/berita",
  Pengumuman: "/informasi/pengumuman",
  Event: "/informasi/event",
};

/** Berita dari konten statis (tanpa `slug`, jadi tanpa halaman detail), untuk mode tanpa database. */
export const BERITA_STATIS: BeritaRingkas[] = Object.entries(HALAMAN_KATEGORI).flatMap(
  ([kategori, path]) =>
    (INFORMASI_PAGES[path]?.blocks ?? []).flatMap((block) => {
      const items =
        block.type === "timeline"
          ? block.items.map((i) => ({ judul: i.title, tanggal: i.date, ringkasan: i.desc }))
          : block.type === "cards"
            ? block.items.map((i) => ({ judul: i.title, tanggal: i.tag ?? "", ringkasan: i.desc }))
            : [];
      return items.map((item) => ({
        ...item,
        id: `${kategori}-${item.judul}`,
        slug: "",
        kategori,
        tag: "",
        gambar_url: "",
        published: true,
      }));
    }),
);
