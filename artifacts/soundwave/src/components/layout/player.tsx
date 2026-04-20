import React, { useState } from "react";
import { Link } from "wouter";
import {
  Play, Pause, SkipBack, SkipForward,
  Volume2, VolumeX, Repeat, Shuffle, Heart,
  ChevronDown, Cast, MoreVertical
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
    const newLiked = !currentSong.liked;
    likeSong.mutate({ id: currentSong.id, data: { liked: newLiked } }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetLikedSongsQueryKey() });
        toast(newLiked ? "Agregado a Me gusta" : "Eliminado de Me gusta");
      }
    });
  };

  const progressPct = duration ? (progress / duration) * 100 : 0;

  /* ── Full-screen expanded player (mobile) ─────────────────── */
  if (mobileExpanded && currentSong) {
    return (
      <div
        className="fixed inset-0 z-[60] flex flex-col"
        style={{ background: "linear-gradient(180deg, #1a0a2e 0%, #0f0f0f 60%)" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 pt-12 pb-4">
          <Button variant="ghost" size="icon" onClick={() => setMobileExpanded(false)}>
            <ChevronDown className="w-6 h-6 text-white" />
          </Button>
          <div className="text-center">
            <p className="text-xs text-white/50 uppercase tracking-widest font-medium">Reproduciendo</p>
          </div>
          <Button variant="ghost" size="icon">
            <MoreVertical className="w-5 h-5 text-white/70" />
          </Button>
        </div>

        {/* Album art */}
        <div className="flex-1 flex items-center justify-center px-8 py-4">
          <div className="w-full max-w-[300px] aspect-square rounded-2xl overflow-hidden shadow-2xl shadow-black/70">
            {currentSong.albumCover ? (
              <img src={currentSong.albumCover} alt={currentSong.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-white/5 flex items-center justify-center">
                <span className="text-white/30 text-sm">Sin portada</span>
              </div>
            )}
          </div>
        </div>

        {/* Song info + like */}
        <div className="px-8 pb-4 flex items-start justify-between">
          <div className="flex-1 min-w-0 mr-4">
            <p className="text-white font-bold text-xl truncate">{currentSong.title}</p>
            <p className="text-white/60 text-sm truncate mt-0.5">{currentSong.artistName}</p>
          </div>
          <Button
            variant="ghost" size="icon"
            className={`mt-0.5 shrink-0 ${currentSong.liked ? "text-primary" : "text-white/50"}`}
            onClick={handleLike}
          >
            <Heart className="w-6 h-6" fill={currentSong.liked ? "currentColor" : "none"} />
          </Button>
        </div>

        {/* Progress */}
        <div className="px-8 pb-4">
          <Slider
            value={[progress]}
            max={duration || 100}
            step={1}
            className="w-full h-1 cursor-pointer"
            onValueChange={(val) => seek(val[0])}
          />
          <div className="flex justify-between text-[11px] text-white/40 mt-1.5 tabular-nums">
            <span>{formatTime(progress)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>

        {/* Controls */}
        <div className="px-8 pb-6">
          <div className="flex items-center justify-between mb-6">
            <Button
              variant="ghost" size="icon"
              className={`w-10 h-10 ${isShuffle ? "text-primary" : "text-white/50"}`}
              onClick={toggleShuffle}
            >
              <Shuffle className="w-5 h-5" />
            </Button>
            <Button variant="ghost" size="icon" className="w-12 h-12 text-white" onClick={prevSong}>
              <SkipBack className="w-6 h-6 fill-current" />
            </Button>
            <Button
              variant="default" size="icon"
              className="w-16 h-16 rounded-full bg-white hover:bg-white/90 text-black shadow-xl shadow-white/10"
              onClick={togglePlayPause}
            >
              {isPlaying
                ? <Pause className="w-7 h-7 fill-current" />
                : <Play className="w-7 h-7 fill-current ml-1" />}
            </Button>
            <Button variant="ghost" size="icon" className="w-12 h-12 text-white" onClick={nextSong}>
              <SkipForward className="w-6 h-6 fill-current" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className={`w-10 h-10 ${isRepeat ? "text-primary" : "text-white/50"}`}
              onClick={toggleRepeat}
            >
              <Repeat className="w-5 h-5" />
            </Button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="text-white/40 shrink-0" onClick={toggleMute}>
              {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </Button>
            <Slider
              value={[isMuted ? 0 : volume * 100]}
              max={100} step={1}
              className="flex-1 h-1 cursor-pointer"
              onValueChange={(val) => setVolume(val[0] / 100)}
            />
          </div>
        </div>

        {/* Safe area */}
        <div className="h-6" />
      </div>
    );
  }

  /* ── Mini bar (shown when collapsed or no song) ─────────────── */
  return (
    <div className="shrink-0 z-50 relative glass-dark">
      {/* Thin progress bar at very top */}
      {currentSong && (
        <div className="h-0.5 bg-white/[0.06] w-full relative">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}

      {/* Mobile compact bar */}
      <div
        className="md:hidden flex items-center gap-3 px-4 h-14 cursor-pointer select-none"
        onClick={() => currentSong && setMobileExpanded(true)}
      >
        {currentSong ? (
          <>
            <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0 shadow-md">
              {currentSong.albumCover ? (
                <img src={currentSong.albumCover} alt={currentSong.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-white/10" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-white truncate leading-tight">{currentSong.title}</p>
              <p className="text-xs text-white/50 truncate">{currentSong.artistName}</p>
            </div>
            <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="w-8 h-8 text-white/60 hover:text-white">
                <Cast className="w-4 h-4" />
              </Button>
              <Button
                variant="ghost" size="icon"
                className="w-10 h-10 text-white hover:text-white"
                onClick={togglePlayPause}
              >
                {isPlaying
                  ? <Pause className="w-5 h-5 fill-current" />
                  : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-sm text-white/30 mx-auto">Selecciona una cancion</p>
        )}
      </div>

      {/* Desktop full player */}
      <div className="hidden md:flex items-center justify-between h-20 px-6">
        {/* Left: song info */}
        <div className="flex items-center gap-3 w-1/4 min-w-[200px]">
          {currentSong ? (
            <>
              <div className="w-12 h-12 rounded-lg overflow-hidden shadow-md shrink-0">
                {currentSong.albumCover ? (
                  <img src={currentSong.albumCover} alt={currentSong.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-white/10" />
                )}
              </div>
              <div className="flex flex-col truncate flex-1 min-w-0">
                <Link href={`/albums/${currentSong.albumId || ''}`} className="text-sm font-semibold text-white hover:underline truncate leading-tight">
                  {currentSong.title}
                </Link>
                <Link href={`/artists/${currentSong.artistId}`} className="text-xs text-white/50 hover:text-white/80 hover:underline truncate">
                  {currentSong.artistName}
                </Link>
              </div>
              <Button
                variant="ghost" size="icon"
                className={`shrink-0 ${currentSong.liked ? "text-primary" : "text-white/30 hover:text-white"}`}
                onClick={handleLike}
              >
                <Heart className="w-4 h-4" fill={currentSong.liked ? "currentColor" : "none"} />
              </Button>
            </>
          ) : (
            <p className="text-sm text-white/25">Sin reproduccion</p>
          )}
        </div>

        {/* Center: controls + progress */}
        <div className="flex flex-col items-center max-w-[45%] w-full gap-2">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost" size="icon"
              className={`w-8 h-8 rounded-full ${isShuffle ? "text-primary" : "text-white/40 hover:text-white"}`}
              onClick={toggleShuffle}
            >
              <Shuffle className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="w-8 h-8 text-white hover:text-white" onClick={prevSong}>
              <SkipBack className="w-4 h-4 fill-current" />
            </Button>
            <Button
              variant="default" size="icon"
              className="w-9 h-9 rounded-full bg-white hover:bg-white/90 text-black shadow-md transition-transform active:scale-95"
              onClick={togglePlayPause}
            >
              {isPlaying
                ? <Pause className="w-4 h-4 fill-current" />
                : <Play className="w-4 h-4 fill-current ml-0.5" />}
            </Button>
            <Button variant="ghost" size="icon" className="w-8 h-8 text-white hover:text-white" onClick={nextSong}>
              <SkipForward className="w-4 h-4 fill-current" />
            </Button>
            <Button
              variant="ghost" size="icon"
              className={`w-8 h-8 rounded-full ${isRepeat ? "text-primary" : "text-white/40 hover:text-white"}`}
              onClick={toggleRepeat}
            >
              <Repeat className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center w-full gap-2 text-[11px] text-white/40">
            <span className="w-9 text-right tabular-nums">{formatTime(progress)}</span>
            <Slider
              value={[progress]}
              max={duration || 100}
              step={1}
              className="w-full cursor-pointer"
              onValueChange={(val) => seek(val[0])}
            />
            <span className="w-9 tabular-nums">{formatTime(duration)}</span>
          </div>
        </div>

        {/* Right: volume */}
        <div className="flex items-center justify-end w-1/4 min-w-[140px] gap-2">
          <Button variant="ghost" size="icon" className="w-7 h-7 text-white/40 hover:text-white" onClick={toggleMute}>
            {isMuted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </Button>
          <Slider
            value={[isMuted ? 0 : volume * 100]}
            max={100} step={1}
            className="w-24 cursor-pointer"
            onValueChange={(val) => setVolume(val[0] / 100)}
          />
        </div>
      </div>
    </div>
  );
}
