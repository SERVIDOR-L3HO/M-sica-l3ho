import React, { useState } from "react";
import { useRoute } from "wouter";
import { Play, Pause, Clock, Calendar, Heart } from "lucide-react";
import { useGetAlbum } from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { SongList } from "@/components/song-list";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function AlbumDetail() {
  const [, params] = useRoute("/albums/:id");
  const albumId = params?.id ? parseInt(params.id) : 0;
  
  const { data: album, isLoading } = useGetAlbum(albumId, {
    query: { enabled: !!albumId }
  });
  
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayer();

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 pb-28 max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row gap-8 items-end">
          <Skeleton className="w-48 h-48 md:w-64 md:h-64 rounded-xl shrink-0" />
          <div className="space-y-4 w-full">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
          </div>
        </div>
        <div className="space-y-4 pt-8">
          <Skeleton className="h-10 w-32" />
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!album) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <h2 className="text-2xl font-bold text-foreground mb-2">Album not found</h2>
          <p>The album you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  const isAlbumPlaying = currentSong?.albumId === album.id && isPlaying;
  
  const handlePlayAlbum = () => {
    if (isAlbumPlaying) {
      togglePlayPause();
    } else if (album.songs?.length > 0) {
      const startSong = currentSong?.albumId === album.id ? currentSong : album.songs[0];
      playSong(startSong, album.songs);
    }
  };

  const totalDuration = album.songs?.reduce((acc, song) => acc + song.duration, 0) || 0;
  const hours = Math.floor(totalDuration / 3600);
  const minutes = Math.floor((totalDuration % 3600) / 60);

  return (
    <div className="p-4 md:p-8 pb-28 max-w-6xl mx-auto space-y-8 relative">
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/20 to-background -z-10 opacity-50 blur-3xl pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row gap-8 items-end"
      >
        <div className="w-48 h-48 md:w-64 md:h-64 shrink-0 shadow-2xl rounded-xl overflow-hidden relative group">
          {album.coverUrl ? (
            <img src={album.coverUrl} alt={album.title} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full bg-muted flex items-center justify-center">
              <span className="text-muted-foreground uppercase tracking-widest text-xs">Album</span>
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Album</p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-foreground drop-shadow-sm">
            {album.title}
          </h1>
          <div className="flex items-center gap-2 mt-2 text-muted-foreground font-medium flex-wrap">
            <span className="text-foreground font-bold">{album.artistName}</span>
            <span>•</span>
            <span>{album.releaseYear}</span>
            <span>•</span>
            <span>{album.trackCount} songs, {hours > 0 ? `${hours} hr ` : ''}{minutes} min</span>
            <span className="px-2 py-0.5 rounded text-xs bg-accent/20 text-accent ml-2">{album.genre}</span>
          </div>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="pt-6"
      >
        <div className="flex items-center gap-6 mb-8">
          <Button 
            size="icon" 
            className="w-14 h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-all"
            onClick={handlePlayAlbum}
            disabled={!album.songs || album.songs.length === 0}
          >
            {isAlbumPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-1" />
            )}
          </Button>
          
          <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full text-muted-foreground hover:text-foreground">
            <Heart className="w-6 h-6" />
          </Button>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-2">
          <SongList 
            songs={album.songs || []} 
            showAlbum={false} 
            showCover={false} 
            contextQueue={album.songs}
          />
        </div>
      </motion.div>
    </div>
  );
}
