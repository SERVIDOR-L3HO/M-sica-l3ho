import React, { useState } from "react";
import { Link } from "wouter";
import { 
  Play, Pause, SkipBack, SkipForward, 
  Volume2, VolumeX, Repeat, Shuffle, Heart, ChevronUp, ChevronDown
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
  
  const [mobileExpanded, setMobileExpanded] = useState(false);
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
        toast(newLikedState ? "Added to Liked Songs" : "Removed from Liked Songs");
      }
    });
  };

  if (!currentSong) {
    return (
      <div className="bg-card border-t border-border flex items-center justify-center shrink-0 z-50 relative h-16 md:h-24">
        <p className="text-sm text-muted-foreground">Select a song to start listening</p>
      </div>
    );
  }

  return (
    <>
      {/* Mobile expanded player overlay */}
      {mobileExpanded && (
        <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-between p-8 md:hidden">
          <div className="w-full flex justify-end">
            <Button variant="ghost" size="icon" onClick={() => setMobileExpanded(false)}>
              <ChevronDown className="w-6 h-6" />
            </Button>
          </div>

          <div className="w-full flex flex-col items-center gap-6">
            {currentSong.albumCover ? (
              <img
                src={currentSong.albumCover}
                alt={currentSong.albumTitle ?? ""}
                className="w-64 h-64 rounded-2xl object-cover shadow-2xl"
              />
            ) : (
              <div className="w-64 h-64 rounded-2xl bg-muted flex items-center justify-center shadow-2xl">
                <span className="text-muted-foreground text-sm">No Cover</span>
              </div>
            )}

            <div className="w-full flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-semibold text-lg text-foreground">{currentSong.title}</span>
                <span className="text-sm text-muted-foreground">{currentSong.artistName}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className={currentSong.liked ? "text-primary" : "text-muted-foreground"}
                onClick={handleLike}
              >
                <Heart className="w-5 h-5" fill={currentSong.liked ? "currentColor" : "none"} />
              </Button>
            </div>

            <div className="w-full flex flex-col gap-2">
              <div className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="tabular-nums w-10 text-right">{formatTime(progress)}</span>
                <Slider
                  value={[progress]}
                  max={duration || 100}
                  step={1}
                  className="flex-1 h-1.5 cursor-pointer"
                  onValueChange={(val) => seek(val[0])}
                />
                <span className="tabular-nums w-10">{formatTime(duration)}</span>
              </div>
            </div>

            <div className="flex items-center gap-6">
              <Button
                variant="ghost"
                size="icon"
                className={`w-10 h-10 rounded-full ${isShuffle ? "text-primary" : "text-muted-foreground"}`}
                onClick={toggleShuffle}
              >
                <Shuffle className="w-5 h-5" />
              </Button>
              <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full" onClick={prevSong}>
                <SkipBack className="w-6 h-6 fill-current" />
              </Button>
              <Button
                variant="default"
                size="icon"
                className="w-16 h-16 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg"
                onClick={togglePlayPause}
              >
                {isPlaying ? (
                  <Pause className="w-7 h-7 fill-current" />
                ) : (
                  <Play className="w-7 h-7 fill-current ml-1" />
                )}
              </Button>
              <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full" onClick={nextSong}>
                <SkipForward className="w-6 h-6 fill-current" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className={`w-10 h-10 rounded-full ${isRepeat ? "text-primary" : "text-muted-foreground"}`}
                onClick={toggleRepeat}
              >
                <Repeat className="w-5 h-5" />
              </Button>
            </div>

            <div className="flex items-center gap-3 w-full">
              <Button variant="ghost" size="icon" className="text-muted-foreground shrink-0" onClick={toggleMute}>
                {isMuted || volume === 0 ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
              </Button>
              <Slider
                value={[isMuted ? 0 : volume * 100]}
                max={100}
                step={1}
                className="flex-1 h-1.5 cursor-pointer"
                onValueChange={(val) => setVolume(val[0] / 100)}
              />
            </div>
          </div>

          <div className="h-8" />
        </div>
      )}

      {/* Compact mobile bar + full desktop bar */}
      <div className="bg-card border-t border-border z-50 relative shrink-0">
        {/* Mobile compact bar */}
        <div
          className="md:hidden flex items-center gap-3 px-4 h-16 cursor-pointer"
          onClick={() => setMobileExpanded(true)}
        >
          {currentSong.albumCover ? (
            <img
              src={currentSong.albumCover}
              alt={currentSong.albumTitle ?? ""}
              className="w-10 h-10 rounded-md object-cover shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-md bg-muted shrink-0" />
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{currentSong.title}</p>
            <p className="text-xs text-muted-foreground truncate">{currentSong.artistName}</p>
          </div>
          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <Button variant="ghost" size="icon" className="w-9 h-9" onClick={prevSong}>
              <SkipBack className="w-4 h-4 fill-current" />
            </Button>
            <Button
              variant="default"
              size="icon"
              className="w-9 h-9 rounded-full bg-primary"
              onClick={togglePlayPause}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </Button>
            <Button variant="ghost" size="icon" className="w-9 h-9" onClick={nextSong}>
              <SkipForward className="w-4 h-4 fill-current" />
            </Button>
          </div>
          <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
        </div>

        {/* Desktop full player */}
        <div className="hidden md:flex items-center justify-between h-24 px-4">
          {/* Song Info */}
          <div className="flex items-center w-1/4 min-w-[200px] gap-4">
            {currentSong.albumCover ? (
              <img 
                src={currentSong.albumCover} 
                alt={currentSong.albumTitle ?? ""} 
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
              className={`shrink-0 ${currentSong.liked ? "text-primary hover:text-primary/80" : "text-muted-foreground hover:text-foreground"}`}
              onClick={handleLike}
            >
              <Heart className="w-4 h-4" fill={currentSong.liked ? "currentColor" : "none"} />
            </Button>
          </div>

          {/* Controls */}
          <div className="flex flex-col items-center max-w-[45%] w-full gap-2">
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" size="icon"
                className={`w-8 h-8 rounded-full ${isShuffle ? "text-primary" : "text-muted-foreground"}`}
                onClick={toggleShuffle}
              >
                <Shuffle className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-foreground" onClick={prevSong}>
                <SkipBack className="w-4 h-4 fill-current" />
              </Button>
              <Button 
                variant="default" size="icon"
                className="w-10 h-10 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-md transition-transform active:scale-95"
                onClick={togglePlayPause}
              >
                {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-1" />}
              </Button>
              <Button variant="ghost" size="icon" className="w-8 h-8 rounded-full text-foreground" onClick={nextSong}>
                <SkipForward className="w-4 h-4 fill-current" />
              </Button>
              <Button 
                variant="ghost" size="icon"
                className={`w-8 h-8 rounded-full ${isRepeat ? "text-primary" : "text-muted-foreground"}`}
                onClick={toggleRepeat}
              >
                <Repeat className="w-4 h-4" />
              </Button>
            </div>
            <div className="flex items-center w-full gap-2 text-xs text-muted-foreground">
              <span className="w-10 text-right tabular-nums">{formatTime(progress)}</span>
              <Slider 
                value={[progress]} max={duration || 100} step={1}
                className="w-full h-1.5 cursor-pointer"
                onValueChange={(val) => seek(val[0])}
              />
              <span className="w-10 tabular-nums">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Volume */}
          <div className="flex items-center justify-end w-1/4 min-w-[150px] gap-2">
            <Button variant="ghost" size="icon" className="w-8 h-8 text-muted-foreground hover:text-foreground" onClick={toggleMute}>
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            <Slider 
              value={[isMuted ? 0 : volume * 100]} max={100} step={1}
              className="w-24 h-1.5 cursor-pointer"
              onValueChange={(val) => setVolume(val[0] / 100)}
            />
          </div>
        </div>
      </div>
    </>
  );
}
