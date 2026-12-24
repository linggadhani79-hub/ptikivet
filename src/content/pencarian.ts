import { PAGES } from "@/content";

export type SearchItem = {
  id: string;
  type: "Halaman" | "Berita" | "Galeri" | "Dokumen";
  title: string;
  description: string;
  href: string;
  keywords: string;
};

type PageOverride = { title: string; description: string; blocks: unknown };

/** Semua halaman sebagai hasil pencarian; `edited` berisi versi dari dashboard bila ada. */
export function indeksHalaman(edited?: Map<string, PageOverride>): SearchItem[] {
  return Object.entries(PAGES).map(([path, fallback]) => {
    const override = edited?.get(path);
    const title = override?.title || fallback.title;
    const description = override?.description || fallback.description;
    const blocks = override?.blocks ?? fallback.blocks;
    return {
      id: `page-${path}`,
      type: "Halaman",
      title,
      description,
      href: path,
      keywords: `${title} ${description} ${JSON.stringify(blocks)}`,
    };
  });
}
