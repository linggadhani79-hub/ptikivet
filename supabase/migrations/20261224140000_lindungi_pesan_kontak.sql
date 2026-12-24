-- Form kontak bisa dipanggil siapa saja langsung lewat API publik Supabase, jadi
-- pembatasannya harus ada di database (validasi di browser mudah dilewati).

-- 1. Batas panjang isi. NOT VALID: hanya berlaku untuk pesan baru, data lama tidak ditolak.
ALTER TABLE public.pesan_kontak
  ADD CONSTRAINT pesan_kontak_panjang CHECK (
    char_length(nama) BETWEEN 1 AND 120
    AND char_length(email) BETWEEN 3 AND 254
    AND email ~ '^[^@[:space:]]+@[^@[:space:]]+$'
    AND char_length(telepon) <= 30
    AND char_length(subjek) <= 200
    AND char_length(pesan) BETWEEN 1 AND 5000
  ) NOT VALID;

-- 2. Pengirim hanya boleh mengisi kolom form; id & created_at selalu dari server.
REVOKE INSERT ON public.pesan_kontak FROM anon, authenticated;
GRANT INSERT (nama, email, telepon, subjek, pesan, dibaca) ON public.pesan_kontak TO anon, authenticated;

DROP POLICY "Anyone can send a message" ON public.pesan_kontak;
CREATE POLICY "Anyone can send a message" ON public.pesan_kontak
  FOR INSERT TO anon, authenticated WITH CHECK (dibaca = false);

-- 3. Batas laju. Alamat IP hanya disimpan sebagai hash dan dihapus setelah satu jam.
CREATE TABLE public.pesan_kontak_laju (
  pengirim text NOT NULL,
  waktu timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX pesan_kontak_laju_waktu_idx ON public.pesan_kontak_laju (waktu);
ALTER TABLE public.pesan_kontak_laju ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.pesan_kontak_laju FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.batasi_pesan_kontak()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  _headers json := nullif(current_setting('request.headers', true), '')::json;
  _pengirim text := md5(coalesce(
    _headers ->> 'cf-connecting-ip',
    split_part(_headers ->> 'x-forwarded-for', ',', 1),
    'tidak-diketahui'
  ));
BEGIN
  -- Diproses satu per satu supaya kiriman serentak tidak lolos dari hitungan.
  PERFORM pg_advisory_xact_lock(hashtext('pesan_kontak_laju'));
  DELETE FROM public.pesan_kontak_laju WHERE waktu < now() - interval '1 hour';

  IF (SELECT count(*) FROM public.pesan_kontak_laju WHERE pengirim = _pengirim) >= 5
     OR (SELECT count(*) FROM public.pesan_kontak_laju) >= 100 THEN
    RAISE EXCEPTION 'Terlalu banyak pesan terkirim. Silakan coba lagi satu jam lagi.';
  END IF;

  INSERT INTO public.pesan_kontak_laju (pengirim) VALUES (_pengirim);
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.batasi_pesan_kontak() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER batasi_pesan_kontak
BEFORE INSERT ON public.pesan_kontak
FOR EACH ROW EXECUTE FUNCTION public.batasi_pesan_kontak();

-- 4. Pustaka media hanya dipakai dashboard; daftar berkasnya tidak perlu terbuka untuk umum.
--    (Gambar yang sudah dipasang di halaman tetap tampil karena memakai URL-nya sendiri.)
DROP POLICY "Media is publicly viewable" ON public.media;
CREATE POLICY "Admins can view media" ON public.media
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
REVOKE SELECT ON public.media FROM anon;
