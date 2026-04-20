import React from "react";
import { Link } from "wouter";
import { Play, Heart, MoreHorizontal, Clock } from "lucide-react";
import { formatTime } from "@/lib/format-time";
import { Song, useLikeSong, getGetLikedSongsQueryKey } from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface SongListProps {
  songs: Song[];
  showAlbum?: boolean;
  showArtist?: boolean;
  showCover?: boolean;
  contextQueue?: Song[];
}

export function SongList({ songs, showAlbum = true, showArtist = true, showCover = true, contextQueue }: SongListProps) {
  const { currentSong, isPlaying, playSong, togglePlayPause, addToQueue } = usePlayer();
  const likeSong = useLikeSong();
  const queryClient = useQueryClient();

  const handlePlay = (song: Song) => {
    if (currentSong?.id === song.id) {
      togglePlayPause();
    } else {
      playSong(song, contextQueue || songs);
    }
  };

  const handleLike = (song: Song) => {
    const newLikedState = !song.liked;
    likeSong.mutate({ 
      id: song.id, 
      data: { liked: newLikedState } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetLikedSongsQueryKey() });
        toast(newLikedState ? "Added to Liked Songs" : "Removed from Liked Songs");
      }
    });
  };

  if (!songs?.length) {
    return <div className="text-center py-8 text-muted-foreground text-sm">No songs available</div>;
  }

  return (
    <div className="w-full">
      <div className="flex items-center px-4 py-2 text-xs font-medium text-muted-foreground uppercase tracking-wider border-b border-border/50 mb-2">
        <div className="w-8 text-center shrink-0">#</div>
        <div className="flex-1 ml-4">Title</div>
        {showAlbum && <div className="flex-1 hidden md:block">Album</div>}
        {showArtist && !showAlbum && <div className="flex-1 hidden md:block">Artist</div>}
        <div className="w-24 text-right hidden sm:block">Plays</div>
        <div className="w-16 text-center flex justify-center shrink-0"><Clock className="w-4 h-4" /></div>
        <div className="w-12 shrink-0"></div>
      </div>
      
      <div className="space-y-1">
        {songs.map((song, index) => {
          const isActive = currentSong?.id === song.id;
          
          return (
            <div 
              key={song.id} 
              className={`group flex items-center px-4 py-2 rounded-md hover:bg-accent/10 transition-colors cursor-pointer ${isActive ? 'bg-accent/5' : ''}`}
              onDoubleClick={() => handlePlay(song)}
            >
              <div className="w-8 text-center text-sm text-muted-foreground shrink-0 relative flex items-center justify-center">
                <span className={`group-hover:hidden ${isActive ? 'text-primary font-bold' : ''}`}>
                  {isActive && isPlaying ? (
                    <div className="w-4 h-4 flex items-end justify-between px-[2px] pb-[2px]">
                      <div className="w-[3px] bg-primary animate-[bounce_1s_infinite] h-2"></div>
                      <div className="w-[3px] bg-primary animate-[bounce_1.2s_infinite] h-3"></div>
                      <div className="w-[3px] bg-primary animate-[bounce_0.8s_infinite] h-1.5"></div>
                    </div>
                  ) : (
                    index + 1
                  )}
                </span>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className={`absolute inset-0 m-auto w-6 h-6 rounded-full hidden group-hover:flex items-center justify-center ${isActive ? 'text-primary' : 'text-foreground'}`}
                  onClick={(e) => { e.stopPropagation(); handlePlay(song); }}
                >
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </Button>
              </div>
              
              <div className="flex-1 flex items-center ml-4 min-w-0 overflow-hidden">
                {showCover && song.albumCover && (
                  <img src={song.albumCover} alt={song.title} className="w-10 h-10 rounded shrink-0 mr-3 object-cover shadow-sm" />
                )}
                <div className="flex flex-col truncate">
                  <span className={`truncate ${isActive ? 'text-primary font-medium' : 'text-foreground'}`}>
                    {song.title}
                  </span>
                  {showArtist && (
                    <Link href={`/artists/${song.artistId}`} className="text-xs text-muted-foreground hover:underline truncate" onClick={(e) => e.stopPropagation()}>
                      {song.artistName}
                    </Link>
                  )}
                </div>
              </div>
              
              {showAlbum && (
                <div className="flex-1 hidden md:flex min-w-0 truncate pr-4 text-sm text-muted-foreground hover:text-foreground transition-colors">
                  <Link href={`/albums/${song.albumId || ''}`} className="truncate hover:underline" onClick={(e) => e.stopPropagation()}>
                    {song.albumTitle}
                  </Link>
                </div>
              )}
              
              <div className="w-24 text-right text-sm tabular-nums text-muted-foreground hidden sm:block shrink-0 pr-4">
                {song.playCount.toLocaleString()}
              </div>
              
              <div className="w-16 text-right text-sm tabular-nums text-muted-foreground shrink-0 pr-4">
                {formatTime(song.duration)}
              </div>
              
              <div className="w-12 flex items-center justify-end shrink-0 gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className={`w-8 h-8 ${song.liked ? 'text-primary hover:text-primary/80 opacity-100' : 'text-muted-foreground hover:text-foreground'}`}
                  onClick={(e) => { e.stopPropagation(); handleLike(song); }}
                >
                  <Heart className="w-4 h-4" fill={song.liked ? "currentColor" : "none"} />
                </Button>
                
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={(e) => e.stopPropagation()}>
                      <MoreHorizontal className="w-4 h-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); addToQueue(song); }}>
                      Add to queue
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={(e) => { e.stopPropagation(); }}>
                      Add to playlist...
                    </DropdownMenuItem>
                    {showArtist && (
                      <DropdownMenuItem asChild>
                        <Link href={`/artists/${song.artistId}`}>Go to artist</Link>
                      </DropdownMenuItem>
                    )}
                    {showAlbum && song.albumId && (
                      <DropdownMenuItem asChild>
                        <Link href={`/albums/${song.albumId}`}>Go to album</Link>
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
