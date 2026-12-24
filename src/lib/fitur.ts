/**
 * Sakelar database. Mati (bawaan): situs memakai konten di `src/content`, modul Supabase tidak
 * pernah diunduh pengunjung, dan panel admin ditutup. Nyalakan dengan mengisi
 * `VITE_DATABASE_AKTIF=true` beserta `VITE_SUPABASE_*` saat build.
 */
export const DATABASE_AKTIF = import.meta.env["VITE_DATABASE_AKTIF"] === "true";
