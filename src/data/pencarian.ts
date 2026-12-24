import { indeksHalaman, type SearchItem } from "@/content/pencarian";
import { supabase } from "@/integrations/supabase/client";
import { fetchBeritaPencarian } from "./berita";
import { fetchDokumen } from "./dokumen";
import { fetchGaleri } from "./galeri";

export async function fetchIndeksPencarian(): Promise<SearchItem[]> {
  const [overridesResult, beritaResult, galeriResult, dokumenResult] = await Promise.allSettled([
    supabase.from("page_content").select("path, title, description, blocks"),
    fetchBeritaPencarian(),
    fetchGaleri(),
    fetchDokumen(),
  ]);

  const overrides =
    overridesResult.status === "fulfilled" ? (overridesResult.value.data ?? []) : [];
  const berita = beritaResult.status === "fulfilled" ? beritaResult.value : [];
  const galeri = galeriResult.status === "fulfilled" ? galeriResult.value : [];
  const dokumen = dokumenResult.status === "fulfilled" ? dokumenResult.value : [];
  const edited = new Map(overrides.map((row) => [row.path, row]));
  return [
    ...indeksHalaman(edited),
    ...berita.map((item) => ({
      id: `berita-${item.id}`,
      type: "Berita" as const,
      title: item.judul,
      description: item.ringkasan || item.kategori,
      href: `/informasi/berita/${item.slug}`,
      keywords: `${item.judul} ${item.ringkasan} ${item.isi} ${item.kategori} ${item.tag}`,
    })),
    ...galeri.map((item) => ({
      id: `galeri-${item.id}`,
      type: "Galeri" as const,
      title: item.judul,
      description: item.deskripsi || item.kategori,
      href: "/informasi/galeri",
      keywords: `${item.judul} ${item.deskripsi ?? ""} ${item.kategori}`,
    })),
    ...dokumen.map((item) => ({
      id: `dokumen-${item.id}`,
      type: "Dokumen" as const,
      title: item.judul,
      description: item.deskripsi || item.kategori,
      href: "/informasi/dokumen",
      keywords: `${item.judul} ${item.deskripsi} ${item.kategori}`,
    })),
  ];
}
