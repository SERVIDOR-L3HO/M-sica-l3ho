import React from "react";
import { Link, useLocation } from "wouter";
import { Home, Search, Library, ListMusic, PlusCircle, Headphones, Music, Mic2, X, Download } from "lucide-react";
import { useListPlaylists } from "@workspace/api-client-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const [location] = useLocation();
  const { data: playlists, isLoading } = useListPlaylists();

  const navItems = [
    { name: "Home", href: "/", icon: Home },
    { name: "Search", href: "/search", icon: Search },
    { name: "Library", href: "/library", icon: Library },
  ];

  const browseItems = [
    { name: "Albums", href: "/albums", icon: Music },
    { name: "Artists", href: "/artists", icon: Mic2 },
    { name: "Importar", href: "/import", icon: Download },
  ];

  const handleLinkClick = () => {
    onClose();
  };

  const sidebarContent = (
    <div className="w-64 bg-card h-full flex flex-col border-r border-border shrink-0">
      <div className="p-6 flex items-center justify-between">
        <Link href="/" onClick={handleLinkClick} className="flex items-center gap-2 text-primary">
          <Headphones className="w-8 h-8" />
          <span className="text-2xl font-bold tracking-tight text-foreground">SoundWave</span>
        </Link>
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden text-muted-foreground hover:text-foreground"
          onClick={onClose}
        >
          <X className="w-5 h-5" />
        </Button>
      </div>

      <ScrollArea className="flex-1 px-4">
        <div className="space-y-1 mb-8">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={handleLinkClick}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive
                    ? "bg-primary/10 text-primary font-medium"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/5"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.name}
              </Link>
            );
          })}
        </div>

        <div className="mb-4 px-3">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
            Browse
          </h3>
          <div className="space-y-1">
            {browseItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={handleLinkClick}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors -ml-3 ${
                    isActive
                      ? "text-primary font-medium"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/5"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.name}
                </Link>
              );
            })}
          </div>
        </div>

        <div className="mt-8 px-3">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              Your Playlists
            </h3>
            <Link href="/playlists" onClick={handleLinkClick}>
              <Button variant="ghost" size="icon" className="h-6 w-6 rounded-full hover:text-primary">
                <PlusCircle className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="space-y-1 -ml-3">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="px-3 py-2">
                  <Skeleton className="h-4 w-3/4 rounded bg-muted/50" />
                </div>
              ))
            ) : playlists?.map((playlist) => (
              <Link
                key={playlist.id}
                href={`/playlists/${playlist.id}`}
                onClick={handleLinkClick}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors truncate ${
                  location === `/playlists/${playlist.id}`
                    ? "text-primary font-medium bg-primary/5"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/5"
                }`}
              >
                <ListMusic className="w-4 h-4 shrink-0" />
                <span className="truncate">{playlist.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </ScrollArea>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar - always visible */}
      <div className="hidden md:flex">{sidebarContent}</div>

      {/* Mobile sidebar - slide in from left */}
      <div
        className={`fixed inset-y-0 left-0 z-40 md:hidden transition-transform duration-300 ease-in-out ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {sidebarContent}
      </div>
    </>
  );
}
