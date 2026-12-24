import { useMemo, useState, type ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowUpRight,
  CalendarDays,
  Newspaper,
  Users,
  Megaphone,
  PartyPopper,
  CalendarClock,
} from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Reveal, SectionHeading } from "./Reveal";
import { cn } from "@/lib/utils";
import { HALAMAN_KATEGORI, KATEGORI_BERITA } from "@/content/berita";
import type { BeritaRingkas } from "@/data/berita";
import { useBeritaPublik, useHomeContent } from "@/data/publik";
import { DATABASE_AKTIF } from "@/lib/fitur";
import { formatTanggalId } from "@/lib/format";
import labIot from "@/assets/lab-iot.jpg";
import labMultimedia from "@/assets/lab-multimedia.jpg";
import labSmart from "@/assets/lab-smart.jpg";

const PLACEHOLDERS = [labMultimedia, labSmart, labIot];

const KATEGORI_ICON: Record<string, typeof Newspaper> = {
  Berita: Newspaper,
  Kegiatan: Users,
  Pengumuman: Megaphone,
  Event: PartyPopper,
  Agenda: CalendarClock,
};

/** Tanpa database hanya kategori yang punya konten statis yang ditampilkan. */
const TABS = KATEGORI_BERITA.filter((k) => DATABASE_AKTIF || k in HALAMAN_KATEGORI);

/** Ke halaman detail bila ada; konten statis (tanpa slug) diarahkan ke halaman kategorinya. */
function LinkBerita({
  item,
  className,
  children,
}: {
  item: BeritaRingkas;
  className: string;
  children: ReactNode;
}) {
  const to = item.slug
    ? `/informasi/berita/${item.slug}`
    : (HALAMAN_KATEGORI[item.kategori] ?? "/informasi/berita");
  return (
    <Link to={to} className={className}>
      {children}
    </Link>
  );
}

export function News() {
  const { news } = useHomeContent();
  const [active, setActive] = useState<string>(KATEGORI_BERITA[0]);
  const [hovered, setHovered] = useState<string | null>(null);

  const { data } = useBeritaPublik();

  const grouped = useMemo(() => {
    const map: Record<string, BeritaRingkas[]> = {};
    for (const kategori of KATEGORI_BERITA) map[kategori] = [];
    for (const item of data ?? []) {
      const key = KATEGORI_BERITA.includes(item.kategori as (typeof KATEGORI_BERITA)[number])
        ? item.kategori
        : KATEGORI_BERITA[0];
      (map[key] ??= []).push(item);
    }
    return map;
  }, [data]);

  const items = (grouped[active] ?? []).slice(0, 3);

  return (
    <section id="berita" className="relative overflow-hidden bg-gradient-news py-20 sm:py-28">
      {/* Gradient mesh statis */}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-mesh opacity-40"
        aria-hidden
      />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading eyebrow={news.eyebrow} title={news.title} description={news.description} />

        <Reveal className="mt-10 flex justify-center">
          <div className="max-w-full overflow-x-auto px-4 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:px-0 [&::-webkit-scrollbar]:hidden">
            <div
              className="inline-flex rounded-full border border-border bg-card p-1 shadow-[var(--shadow-card)]"
              onMouseLeave={() => setHovered(null)}
            >
              {TABS.map((tab) => {
                const Icon = KATEGORI_ICON[tab] ?? Newspaper;
                // Pill emas ikut kursor saat hover (tanpa klik); kembali ke tab
                // yang benar-benar aktif begitu pointer keluar dari grup tab.
                const indicated = (hovered ?? active) === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActive(tab)}
                    onMouseEnter={() => setHovered(tab)}
                    className={cn(
                      "relative flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-semibold transition-colors",
                      // text-primary-deep, bukan text-accent-foreground: latar pill di
                      // bawah ini (--gradient-gold) selalu cerah di kedua mode, tapi
                      // accent-foreground dibalik jadi putih di mode gelap — lihat
                      // catatan yang sama di button.tsx variant "hero".
                      indicated ? "text-primary-deep" : "text-muted-foreground hover:text-primary",
                    )}
                  >
                    {indicated ? (
                      <motion.span
                        layoutId="news-tab"
                        className="absolute inset-0 rounded-full bg-[image:var(--gradient-gold)]"
                        transition={{ type: "spring", stiffness: 320, damping: 30 }}
                      />
                    ) : null}
                    <motion.span
                      className="relative inline-flex"
                      animate={active === tab ? { rotate: [0, -12, 12, 0] } : { rotate: 0 }}
                      transition={{ duration: 0.4, ease: "easeInOut" }}
                    >
                      <Icon className="size-3.5" />
                    </motion.span>
                    <span className="relative">{tab}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.div
            key={active}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10"
          >
            {items.length === 0 ? (
              <p className="rounded-3xl border border-dashed border-border bg-card/60 p-10 text-center text-sm text-muted-foreground">
                Belum ada {active.toLowerCase()} yang diterbitkan.
              </p>
            ) : (
              <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
                <article className="card-elevated group relative flex h-full min-h-[22rem] flex-col justify-end overflow-hidden rounded-3xl border-accent-glow">
                  <img
                    src={items[0]!.gambar_url || PLACEHOLDERS[0]}
                    alt={items[0]!.judul}
                    loading="lazy"
                    width={1200}
                    height={900}
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-[linear-gradient(to_top,oklch(0.21_0.075_265/0.92),transparent_65%)]" />
                  <div className="relative p-7 sm:p-8">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/90 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-md">
                      <CalendarDays className="size-3.5" /> {formatTanggalId(items[0]!.tanggal)}
                    </span>
                    <h3 className="mt-4 text-2xl font-bold leading-snug text-hero-foreground">
                      {items[0]!.judul}
                    </h3>
                    <p className="mt-2 max-w-md text-sm leading-relaxed text-hero-foreground/80">
                      {items[0]!.ringkasan}
                    </p>
                    <LinkBerita
                      item={items[0]!}
                      className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-hero-foreground"
                    >
                      Baca Selengkapnya <ArrowUpRight className="size-4" />
                    </LinkBerita>
                  </div>
                </article>

                {items.length > 1 ? (
                  <div className="flex flex-col gap-5">
                    {items.slice(1).map((item, i) => (
                      <article
                        key={item.id}
                        className="card-elevated group flex h-full gap-4 rounded-2xl p-4 border-accent-glow"
                      >
                        <div className="h-20 w-24 shrink-0 overflow-hidden rounded-xl">
                          <img
                            src={item.gambar_url || PLACEHOLDERS[(i + 1) % PLACEHOLDERS.length]}
                            alt={item.judul}
                            loading="lazy"
                            width={300}
                            height={300}
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          {item.tag ? (
                            <span className="inline-flex rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-widest text-accent-foreground">
                              {item.tag}
                            </span>
                          ) : null}
                          <h3 className="mt-1 line-clamp-2 text-sm font-bold leading-snug text-foreground">
                            <LinkBerita
                              item={item}
                              className="transition-colors hover:text-primary"
                            >
                              {item.judul}
                            </LinkBerita>
                          </h3>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatTanggalId(item.tanggal)}
                          </p>
                        </div>
                      </article>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
