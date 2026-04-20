import React from "react";
import { Link } from "wouter";
import { Play } from "lucide-react";
import { 
  useGetFeaturedContent, 
  useGetTrendingSongs, 
  useGetNewReleases 
} from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { Button } from "@/components/ui/button";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { ItemCard, CardGrid } from "@/components/card-grid";
import { SongList } from "@/components/song-list";
import { motion } from "framer-motion";

export default function Home() {
  const { data: featured, isLoading: isLoadingFeatured } = useGetFeaturedContent();
  const { data: trending, isLoading: isLoadingTrending } = useGetTrendingSongs();
  const { data: newReleases, isLoading: isLoadingNewReleases } = useGetNewReleases();
  const { playSong } = usePlayer();

  if (isLoadingFeatured || isLoadingTrending || isLoadingNewReleases) {
    return (
      <div className="p-8 space-y-12">
        <div className="space-y-4">
          <Skeleton className="h-10 w-48 bg-muted" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Skeleton className="h-24 rounded-lg bg-muted" />
            <Skeleton className="h-24 rounded-lg bg-muted" />
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-32 bg-muted" />
          <CardGrid>
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-md bg-muted" />
                <Skeleton className="h-4 w-3/4 bg-muted" />
                <Skeleton className="h-3 w-1/2 bg-muted" />
              </div>
            ))}
          </CardGrid>
        </div>
      </div>
    );
  }

  const heroAlbum = featured?.featuredAlbums?.[0];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="p-4 md:p-8 pb-28 space-y-8 md:space-y-12"
    >
      {/* Hero Section */}
      {heroAlbum && (
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/40 to-background border border-primary/20 shadow-2xl p-5 md:p-12 flex flex-col md:flex-row items-center gap-5 md:gap-8">
          <div className="absolute inset-0 bg-noise opacity-10 pointer-events-none mix-blend-overlay"></div>
          
          <div className="w-48 h-48 md:w-64 md:h-64 shrink-0 shadow-2xl">
            {heroAlbum.coverUrl ? (
              <img src={heroAlbum.coverUrl} alt={heroAlbum.title} className="w-full h-full object-cover rounded-xl" />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center rounded-xl">
                <span className="text-muted-foreground uppercase tracking-widest text-xs">Featured</span>
              </div>
            )}
          </div>
          
          <div className="flex-1 space-y-4 z-10 text-center md:text-left">
            <div className="inline-flex items-center rounded-full border border-primary/50 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary backdrop-blur-sm shadow-sm">
              New Release
            </div>
            <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white drop-shadow-md">
              {heroAlbum.title}
            </h1>
            <p className="text-xl text-white/80 font-medium">{heroAlbum.artistName}</p>
            <div className="pt-4 flex items-center justify-center md:justify-start gap-4">
              <Button size="lg" className="rounded-full font-bold px-8 shadow-lg hover:scale-105 transition-transform" asChild>
                <Link href={`/albums/${heroAlbum.id}`}>Listen Now</Link>
              </Button>
              <Button size="lg" variant="outline" className="rounded-full font-bold px-8 bg-background/50 backdrop-blur-sm border-white/20 text-white hover:bg-white/10 hover:text-white transition-colors" asChild>
                <Link href={`/artists/${heroAlbum.artistId}`}>View Artist</Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Trending Songs */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Trending Now</h2>
        </div>
        <div className="bg-card border border-border/50 rounded-xl overflow-hidden shadow-sm">
          <SongList songs={trending?.slice(0, 5) || []} showCover={true} />
        </div>
      </section>

      {/* New Releases */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold tracking-tight">New Releases</h2>
          <Link href="/albums" className="text-sm font-medium text-muted-foreground hover:text-foreground uppercase tracking-wider transition-colors">
            Show all
          </Link>
        </div>
        <CardGrid>
          {newReleases?.map((album) => (
            <ItemCard
              key={album.id}
              id={album.id}
              title={album.title}
              subtitle={album.artistName}
              imageUrl={album.coverUrl}
              href={`/albums/${album.id}`}
              type="album"
            />
          ))}
        </CardGrid>
      </section>

      {/* Featured Artists */}
      <section>
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold tracking-tight">Featured Artists</h2>
          <Link href="/artists" className="text-sm font-medium text-muted-foreground hover:text-foreground uppercase tracking-wider transition-colors">
            Show all
          </Link>
        </div>
        <CardGrid>
          {featured?.featuredArtists?.slice(0, 6).map((artist) => (
            <ItemCard
              key={artist.id}
              id={artist.id}
              title={artist.name}
              imageUrl={artist.imageUrl}
              href={`/artists/${artist.id}`}
              type="artist"
            />
          ))}
        </CardGrid>
      </section>
    </motion.div>
  );
}
