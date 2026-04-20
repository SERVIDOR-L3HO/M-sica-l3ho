import React from "react";
import { Link } from "wouter";
import { 
  Play, Pause, SkipBack, SkipForward, 
  Volume2, VolumeX, Repeat, Shuffle, Heart
} from "lucide-react";
import { usePlayer } from "@/contexts/player-context";
import { formatTime } from "@/lib/format-time";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { useLikeSong, getGetLikedSongsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

export function Player() {
  const { 
    currentSong, isPlaying, progress, duration, 
    volume, isMuted, isShuffle, isRepeat,
    togglePlayPause, nextSong, prevSong, seek,
    setVolume, toggleMute, toggleShuffle, toggleRepeat
  } = usePlayer();
  
  const queryClient = useQueryClient();
  const likeSong = useLikeSong();

  const handleLike = () => {
    if (!currentSong) return;
    const newLikedState = !currentSong.liked;
    
    likeSong.mutate({ 
      id: currentSong.id, 
      data: { liked: newLikedState } 
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetLikedSongsQueryKey() });
        // Ideally we'd update the current song context here or invalidate its query too
        toast(newLikedState ? "Added to Liked Songs" : "Removed from Liked Songs");
      }
    });
  };

  if (!currentSong) {
    return (
      <div className="h-24 bg-card border-t border-border flex items-center justify-center text-muted-foreground z-50 relative shrink-0">
        <p className="text-sm">Select a song to start listening</p>
      </div>
    );
  }

  return (
    <div className="h-24 bg-card border-t border-border px-4 flex items-center justify-between z-50 relative shrink-0">
      {/* Song Info */}
      <div className="flex items-center w-1/4 min-w-[200px] gap-4">
        {currentSong.albumCover ? (
          <img 
            src={currentSong.albumCover} 
            alt={currentSong.albumTitle} 
            className="w-14 h-14 rounded-md object-cover shadow-sm"
          />
        ) : (
          <div className="w-14 h-14 rounded-md bg-muted flex items-center justify-center">
            <span className="text-muted-foreground text-xs">No Cover</span>
          </div>
        )}
        
        <div className="flex flex-col truncate">
          <Link href={`/albums/${currentSong.albumId || ''}`} className="font-medium text-sm hover:underline truncate">
            {currentSong.title}
          </Link>
          <Link href={`/artists/${currentSong.artistId}`} className="text-xs text-muted-foreground hover:underline truncate">
            {currentSong.artistName}
          </Link>
        </div>
        
        <Button 
          variant="ghost" 
          size="icon" 
          className={`shrink-0 ${currentSong.liked ? 'text-primary hover:text-primary/80' : 'text-muted-foreground hover:text-foreground'}`}
          onClick={handleLike}
        >
          <Heart className="w-4 h-4" fill={currentSong.liked ? "currentColor" : "none"} />
        </Button>
      </div>
      
      {/* Controls */}
      <div className="flex flex-col items-center max-w-[45%] w-full gap-2">
        <div className="flex items-center gap-4">
          <Button 
            variant="ghost" 
            size="icon" 
            className={`w-8 h-8 rounded-full ${isShuffle ? 'text-primary' : 'text-muted-foreground'}`}
            onClick={toggleShuffle}
          >
            <Shuffle className="w-4 h-4" />
          </Button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-8 h-8 rounded-full text-foreground"
            onClick={prevSong}
          >
            <SkipBack className="w-4 h-4 fill-current" />
          </Button>
          
          <Button 
            variant="default" 
            size="icon" 
            className="w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-md transition-transform active:scale-95"
            onClick={togglePlayPause}
          >
            {isPlaying ? (
              <Pause className="w-4 h-4 fill-current" />
            ) : (
              <Play className="w-4 h-4 fill-current ml-1" />
            )}
          </Button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className="w-8 h-8 rounded-full text-foreground"
            onClick={nextSong}
          >
            <SkipForward className="w-4 h-4 fill-current" />
          </Button>
          
          <Button 
            variant="ghost" 
            size="icon" 
            className={`w-8 h-8 rounded-full ${isRepeat ? 'text-primary' : 'text-muted-foreground'}`}
            onClick={toggleRepeat}
          >
            <Repeat className="w-4 h-4" />
          </Button>
        </div>
        
        <div className="flex items-center w-full gap-2 text-xs text-muted-foreground">
          <span className="w-10 text-right tabular-nums">{formatTime(progress)}</span>
          <Slider 
            value={[progress]} 
            max={duration || 100} 
            step={1}
            className="w-full h-1.5 cursor-pointer"
            onValueChange={(val) => seek(val[0])}
          />
          <span className="w-10 tabular-nums">{formatTime(duration)}</span>
        </div>
      </div>
      
      {/* Volume */}
      <div className="flex items-center justify-end w-1/4 min-w-[150px] gap-2">
        <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={toggleMute}>
          {isMuted || volume === 0 ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
        </Button>
        <Slider 
          value={[isMuted ? 0 : volume * 100]} 
          max={100} 
          step={1}
          className="w-24 h-1.5 cursor-pointer"
          onValueChange={(val) => setVolume(val[0] / 100)}
        />
      </div>
    </div>
  );
}
