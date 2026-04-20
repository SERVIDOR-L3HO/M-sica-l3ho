import React from "react";
import { Link, useLocation } from "wouter";
import { Home, Search, Library, ListMusic, PlusCircle, Music, Mic2, Download, Headphones, Compass } from "lucide-react";
import { useListPlaylists } from "@workspace/api-client-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const [location] = useLocation();
  const { data: playlists, isLoading } = useListPlaylists();

  const navItems = [
    { name: "Principal", href: "/", icon: Home },
    { name: "Buscar", href: "/search", icon: Search },
    { name: "Biblioteca", href: "/library", icon: Library },
  ];

  const exploreItems = [
    { name: "Albums", href: "/albums", icon: Music },
    { name: "Artistas", href: "/artists", icon: Mic2 },
    { name: "Explorar", href: "/albums", icon: Compass },
    { name: "Importar", href: "/import", icon: Download },
  ];

  return (
    <aside className="hidden md:flex w-56 flex-col shrink-0 glass-dark border-r border-white/[0.06] h-full">
      <div className="px-5 pt-6 pb-4">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
            <Headphones className="w-4 h-4 text-primary" />
          </div>
          <span className="text-base font-bold tracking-tight text-white">SoundWave</span>
        </Link>
      </div>

      <ScrollArea className="flex-1 px-3 pb-4">
        <div className="space-y-0.5 mb-6">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = item.href === "/" ? location === "/" : location.startsWith(item.href);
            return (
              <Link
                key={item.name}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                  isActive
                    ? "bg-primary/15 text-primary font-medium"
                    : "text-[#aaa] hover:text-white hover:bg-white/[0.06]"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? "stroke-[2.5]" : "stroke-[1.5]"}`} />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="mb-6">
          <p className="text-[10px] font-semibold text-[#555] uppercase tracking-widest px-3 mb-2">
            Explorar
          </p>
          <div className="space-y-0.5">
            {exploreItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.startsWith(item.href) && item.href !== "/";
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-all duration-150 ${
                    isActive
                      ? "bg-primary/15 text-primary font-medium"
                      : "text-[#aaa] hover:text-white hover:bg-white/[0.06]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0 stroke-[1.5]" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between px-3 mb-2">
            <p className="text-[10px] font-semibold text-[#555] uppercase tracking-widest">
              Playlists
            </p>
            <Link href="/playlists">
              <Button variant="ghost" size="icon" className="h-5 w-5 rounded-full hover:text-primary text-[#555]">
                <PlusCircle className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>

          <div className="space-y-0.5">
            {isLoading
              ? Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="px-3 py-2.5">
                    <Skeleton className="h-3.5 w-3/4 rounded bg-white/5" />
                  </div>
                ))
              : playlists?.map((pl) => (
                  <Link
                    key={pl.id}
                    href={`/playlists/${pl.id}`}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm truncate transition-all duration-150 ${
                      location === `/playlists/${pl.id}`
                        ? "text-primary font-medium bg-primary/10"
                        : "text-[#888] hover:text-white hover:bg-white/[0.06]"
                    }`}
                  >
                    <ListMusic className="w-4 h-4 shrink-0 stroke-[1.5]" />
                    <span className="truncate">{pl.name}</span>
                  </Link>
                ))}
          </div>
        </div>
      </ScrollArea>
    </aside>
  );
}
