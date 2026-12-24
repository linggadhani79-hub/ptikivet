import { useEffect, useRef, useState } from "react";

/** Ponsel & tablet: cukup gambar diam (tech-bg.webp), videonya (1,1 MB) tidak diunduh. */
const LAYAR_SENTUH = "(max-width: 767px), (hover: none) and (pointer: coarse)";
const GAMBAR_KOSONG = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";

/**
 * Video baru dimuat & diputar begitu section-nya mendekati viewport, bukan langsung
 * saat halaman dibuka. Perlu begini karena beberapa section (Hero, CtaBanner, dll)
 * sama-sama memakai video ini — memutar semuanya sekaligus di awal membuat instance
 * yang posisinya di bawah (misalnya CtaBanner) kehilangan "rebutan" bandwidth dan
 * gagal diputar (request-nya dibatalkan browser), sehingga cuma tampil gradien polos.
 */
export function VideoBackground({ className = "" }: { className?: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || window.matchMedia(LAYAR_SENTUH).matches) return;
    if (typeof IntersectionObserver === "undefined") {
      setActive(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        // Dijeda lagi saat keluar layar supaya decoder video tidak terus bekerja.
        const terlihat = entries[0]?.isIntersecting ?? false;
        if (terlihat) {
          setActive(true);
          videoRef.current?.play().catch(() => {});
        } else {
          videoRef.current?.pause();
        }
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (active) videoRef.current?.play().catch(() => {});
  }, [active]);

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden
    >
      {/* <picture> memilih lewat media query, jadi tampil tanpa menunggu JavaScript dan
          desktop tidak ikut mengunduh gambarnya. */}
      <picture>
        <source media={LAYAR_SENTUH} srcSet="/tech-bg.webp" type="image/webp" />
        <img src={GAMBAR_KOSONG} alt="" className="absolute inset-0 h-full w-full object-cover" />
      </picture>
      {active ? (
        <video
          ref={videoRef}
          className="absolute left-1/2 top-1/2 h-full w-full -translate-x-1/2 -translate-y-1/2 object-cover"
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
        >
          <source src="/tech-bg.mp4" type="video/mp4" />
        </video>
      ) : null}
      {/* Sama kuat di kedua mode — sempat lebih tipis di mode gelap (dark:/40,
          dark:opacity-25), padahal tidak ada alasan video mentahnya (yang bisa
          saja punya frame terang) butuh perlindungan LEBIH SEDIKIT di mode
          gelap. Teks di atasnya (text-hero-foreground) sama-sama butuh
          kontras cukup di kedua mode. */}
      <div className="absolute inset-0 bg-primary-deep/80 mix-blend-multiply" />
      <div className="absolute inset-0 bg-hero-gradient opacity-50" />
    </div>
  );
}
