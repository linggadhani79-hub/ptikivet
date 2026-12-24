import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { FileDown, Images, Loader2, Newspaper, Search, Text } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { indeksHalaman } from "@/content/pencarian";
import { useIndeksPencarian } from "@/data/publik";

const TYPE_ICONS = { Halaman: Text, Berita: Newspaper, Galeri: Images, Dokumen: FileDown };

export function SiteSearch({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const searchQuery = useIndeksPencarian(open);
  const items = useMemo(
    () => searchQuery.data ?? (open ? indeksHalaman() : []),
    [searchQuery.data, open],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const results = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase("id-ID");
    if (!normalized) return [];
    return items
      .filter((item) => item.keywords.toLocaleLowerCase("id-ID").includes(normalized))
      .slice(0, 30);
  }, [query, items]);

  function openResult(href: string) {
    setOpen(false);
    setQuery("");
    void navigate({ to: href });
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size={compact ? "default" : "icon"}
        aria-label="Cari isi situs"
        title="Cari isi situs"
        onClick={() => setOpen(true)}
        className={cn(compact ? "w-full justify-start" : "rounded-full", className)}
      >
        <Search />
        {compact ? <span>Cari isi situs</span> : null}
      </Button>
      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="Cari halaman, berita, galeri, atau dokumen…"
        />
        <CommandList className="max-h-[min(60vh,480px)]">
          {searchQuery.isLoading ? (
            <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
              <Loader2 className="size-4 animate-spin" /> Memuat isi situs…
            </div>
          ) : query.trim() ? (
            <>
              <CommandEmpty>Tidak ada hasil yang cocok.</CommandEmpty>
              <CommandGroup heading={`${results.length} hasil ditemukan`}>
                {results.map((item) => {
                  const Icon = TYPE_ICONS[item.type];
                  return (
                    <CommandItem
                      key={item.id}
                      value={`${item.title} ${item.keywords}`}
                      onSelect={() => openResult(item.href)}
                      className="items-start gap-3 rounded-xl px-3 py-3"
                    >
                      <span className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
                        <Icon />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item.title}</span>
                        <span className="mt-0.5 block line-clamp-2 text-xs text-muted-foreground">
                          {item.type} · {item.description}
                        </span>
                      </span>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </>
          ) : (
            <div className="px-4 py-10 text-center text-sm text-muted-foreground">
              Ketik kata kunci untuk mencari seluruh isi situs.
            </div>
          )}
        </CommandList>
      </CommandDialog>
    </>
  );
}
