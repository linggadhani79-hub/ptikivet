import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";

/**
 * Pintu masuk tunggal untuk komponen WebGL (three.js, react-three-fiber, Rapier).
 *
 * JANGAN import Silk/Dither/Lanyard/GradientWaves langsung dari halaman: library-nya
 * berukuran beberapa MB dan akan ikut di skrip utama, padahal hanya bisa jalan di browser. `import.meta.env.SSR` diganti konstanta saat build, jadi di
 * bundle server cabang `lazy(() => import(...))` terbuang seluruhnya.
 */
const Kosong = () => null;

/** Hiasan 3D yang gagal diunduh cukup tidak tampil, jangan sampai menjatuhkan satu halaman. */
const gagalMuat = () => ({ default: Kosong }) as never;

const SilkInner: ComponentType<React.ComponentProps<typeof import("./Silk").default>> = import.meta
  .env.SSR
  ? Kosong
  : lazy(() => import("./Silk").catch(gagalMuat));

const DitherInner: ComponentType<React.ComponentProps<typeof import("./Dither").default>> =
  import.meta.env.SSR ? Kosong : lazy(() => import("./Dither").catch(gagalMuat));

const GradientWavesInner: ComponentType<
  React.ComponentProps<typeof import("./GradientWaves").default>
> = import.meta.env.SSR ? Kosong : lazy(() => import("./GradientWaves").catch(gagalMuat));

const LanyardInner: ComponentType<React.ComponentProps<typeof import("./Lanyard").default>> =
  import.meta.env.SSR ? Kosong : lazy(() => import("./Lanyard").catch(gagalMuat));

/** Mulai unduh modul Lanyard lebih awal (mis. saat kartu di-hover) supaya klik terasa instan. */
export function preloadLanyard() {
  if (!import.meta.env.SSR) void import("./Lanyard").catch(() => {});
}

/** Baru memasang isinya saat mendekati viewport, jadi library 3D tidak diunduh sebelum perlu. */
function SaatTerlihat({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [tampil, setTampil] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setTampil(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setTampil(true);
        observer.disconnect();
      },
      { rootMargin: "300px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className="h-full w-full">
      {tampil ? <Suspense fallback={null}>{children}</Suspense> : null}
    </div>
  );
}

export function Silk(props: React.ComponentProps<typeof SilkInner>) {
  return (
    <SaatTerlihat>
      <SilkInner {...props} />
    </SaatTerlihat>
  );
}

export function Dither(props: React.ComponentProps<typeof DitherInner>) {
  return (
    <SaatTerlihat>
      <DitherInner {...props} />
    </SaatTerlihat>
  );
}

export function GradientWaves(props: React.ComponentProps<typeof GradientWavesInner>) {
  return (
    <SaatTerlihat>
      <GradientWavesInner {...props} />
    </SaatTerlihat>
  );
}

export function Lanyard({
  fallback,
  ...props
}: React.ComponentProps<typeof LanyardInner> & { fallback: ReactNode }) {
  return (
    <Suspense fallback={fallback}>
      <LanyardInner {...props} />
    </Suspense>
  );
}
