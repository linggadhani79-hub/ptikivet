import { useQuery } from "@tanstack/react-query";
import { PAGES } from "@/content";
import { BERITA_STATIS } from "@/content/berita";
import { DEFAULT_FOOTER, DEFAULT_HOME } from "@/content/situs";
import { DATABASE_AKTIF } from "@/lib/fitur";

/**
 * Satu-satunya jalan halaman publik membaca data. Setiap hook mengembalikan konten statis
 * selama database mati atau belum menjawab. Modul Supabase di-import dinamis supaya tidak
 * ikut terunduh kalau tidak dipakai — jangan import `@/data/*` lain dari komponen publik.
 */
function useData<T>(key: readonly unknown[], load: () => Promise<T>, enabled = true) {
  return useQuery({
    queryKey: key,
    queryFn: load,
    enabled: DATABASE_AKTIF && enabled,
    staleTime: 5 * 60_000,
    refetchOnWindowFocus: false,
  });
}

export function useHomeContent() {
  const { data } = useData(["site-settings", "home"], () =>
    import("./pengaturan").then((m) => m.fetchHomeContent()),
  );
  return data ?? DEFAULT_HOME;
}

export function useFooterContent() {
  const { data } = useData(["site-settings", "footer"], () =>
    import("./pengaturan").then((m) => m.fetchFooterContent()),
  );
  return data ?? DEFAULT_FOOTER;
}

export function usePageContent(path: string) {
  const { data } = useData(["page-content", path], () =>
    import("./cms").then((m) => m.fetchPageOverride(path)),
  );
  return data ?? PAGES[path];
}

export function useBeritaPublik() {
  const { data, isLoading } = useData(["berita", "publik"], () =>
    import("./berita").then((m) => m.fetchBeritaPublik()),
  );
  return { data: DATABASE_AKTIF ? data : BERITA_STATIS, isLoading };
}

export function useBerita(slug: string) {
  return useData(["berita", "slug", slug], () =>
    import("./berita").then((m) => m.fetchBeritaBySlug(slug)),
  );
}

export function useGaleri() {
  return useData(["galeri"], () => import("./galeri").then((m) => m.fetchGaleri()));
}

export function useDokumen() {
  return useData(["dokumen"], () => import("./dokumen").then((m) => m.fetchDokumen()));
}

export function useIndeksPencarian(enabled: boolean) {
  return useData(
    ["site-search"],
    () => import("./pencarian").then((m) => m.fetchIndeksPencarian()),
    enabled,
  );
}
