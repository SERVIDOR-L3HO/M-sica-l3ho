import React from "react";
import { useRoute } from "wouter";
import { Play, Pause } from "lucide-react";
import { useGetArtist } from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { SongList } from "@/components/song-list";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function ArtistDetail() {
  const [, params] = useRoute("/artists/:id");
  const artistId = params?.id ? parseInt(params.id) : 0;
  
  const { data: artist, isLoading } = useGetArtist(artistId, {
    query: { enabled: !!artistId }
  });
  
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayer();

  if (isLoading) {
    return (
      <div className="space-y-8 pb-24">
        <Skeleton className="w-full h-[40vh] min-h-[300px] rounded-none" />
        <div className="max-w-6xl mx-auto px-8 space-y-12">
          <div className="space-y-4">
            <Skeleton className="h-8 w-32" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-8 w-32" />
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className="aspect-square rounded-xl" />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!artist) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <h2 className="text-2xl font-bold text-foreground mb-2">Artist not found</h2>
          <p>The artist you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  const isArtistPlaying = currentSong?.artistId === artist.id && isPlaying;
  
  const handlePlayArtist = () => {
    if (isArtistPlaying) {
      togglePlayPause();
    } else if (artist.topSongs?.length > 0) {
      playSong(artist.topSongs[0], artist.topSongs);
    }
  };

  return (
    <div className="pb-24 relative">
      {/* Hero Header */}
      <div className="relative w-full h-[40vh] min-h-[300px] flex items-end">
        {artist.imageUrl ? (
          <img src={artist.imageUrl} alt={artist.name} className="absolute inset-0 w-full h-full object-cover" />
        ) : (
          <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-primary/80 to-accent" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/80 to-transparent" />
        
        <div className="relative z-10 px-8 pb-8 max-w-6xl mx-auto w-full">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex items-center gap-2 mb-2"
          >
            <span className="text-xs font-bold uppercase tracking-wider text-primary px-2 py-1 bg-primary/10 rounded-sm">
              Verified Artist
            </span>
          </motion.div>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-5xl md:text-8xl font-black tracking-tighter text-white drop-shadow-lg mb-4"
          >
            {artist.name}
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-white/80 font-medium"
          >
            {artist.monthlyListeners.toLocaleString()} monthly listeners
          </motion.p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-8 pt-8 space-y-12">
        <div className="flex items-center gap-4">
          <Button 
            size="icon" 
            className="w-14 h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-all"
            onClick={handlePlayArtist}
            disabled={!artist.topSongs || artist.topSongs.length === 0}
          >
            {isArtistPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-1" />
            )}
          </Button>
          
          <Button variant="outline" className="rounded-full font-bold">
            Follow
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          <div className="lg:col-span-2 space-y-8">
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-6">Popular</h2>
              <div className="bg-card border border-border/50 rounded-xl p-2">
                <SongList 
                  songs={artist.topSongs?.slice(0, 5) || []} 
                  showArtist={false} 
                  showCover={true}
                  contextQueue={artist.topSongs}
                />
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-6">Discography</h2>
              <CardGrid>
                {artist.albums?.map((album) => (
                  <ItemCard
                    key={album.id}
                    id={album.id}
                    title={album.title}
                    subtitle={album.releaseYear.toString()}
                    imageUrl={album.coverUrl}
                    href={`/albums/${album.id}`}
                    type="album"
                  />
                ))}
              </CardGrid>
            </section>
          </div>

          <div className="space-y-8">
            <section className="bg-card border border-border/50 rounded-xl p-6">
              <h2 className="text-xl font-bold tracking-tight mb-4">About</h2>
              {artist.imageUrl && (
                <div className="aspect-square rounded-full overflow-hidden mb-6 w-32 h-32 mx-auto">
                  <img src={artist.imageUrl} alt={artist.name} className="w-full h-full object-cover" />
                </div>
              )}
              <div className="space-y-4 text-sm text-muted-foreground">
                <p className="leading-relaxed whitespace-pre-line">
                  {artist.bio || "No biography available for this artist."}
                </p>
                <div className="pt-4 border-t border-border/50 grid grid-cols-2 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-foreground">{artist.albumCount}</div>
                    <div className="text-xs uppercase tracking-wider">Albums</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-foreground">{artist.songCount}</div>
                    <div className="text-xs uppercase tracking-wider">Songs</div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
