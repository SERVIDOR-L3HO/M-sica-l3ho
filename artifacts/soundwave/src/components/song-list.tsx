import React from "react";
import { Link } from "wouter";
import { Play, Heart, MoreVertical } from "lucide-react";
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

export function SongList({
  songs,
  showAlbum = true,
  showArtist = true,
  showCover = true,
  contextQueue,
}: SongListProps) {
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
    const newLiked = !song.liked;
    likeSong.mutate(
      { id: song.id, data: { liked: newLiked } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetLikedSongsQueryKey() });
          toast(newLiked ? "Agregado a Me gusta" : "Eliminado de Me gusta");
        },
      }
    );
  };

  if (!songs?.length) {
    return (
      <div className="text-center py-10 text-white/30 text-sm">
        Sin canciones disponibles
      </div>
    );
  }

  return (
    <div className="w-full">
      {songs.map((song, index) => {
        const isActive = currentSong?.id === song.id;

        return (
          <div
            key={song.id}
            className={`yt-row group ${isActive ? "active" : ""}`}
            onClick={() => handlePlay(song)}
          >
            {/* Thumbnail / index */}
            <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 relative">
              {showCover && song.albumCover ? (
                <>
                  <img
                    src={song.albumCover}
                    alt={song.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                    <Play className="w-4 h-4 fill-white text-white" />
                  </div>
                </>
              ) : (
                <div
                  className={`w-full h-full flex items-center justify-center rounded-lg ${
                    isActive ? "bg-primary/20" : "bg-white/5"
                  }`}
                >
                  {isActive && isPlaying ? (
                    <div className="flex items-end gap-[2px] h-4 w-5">
                      <div className="w-[3px] rounded-full bg-primary eq-bar-1" />
                      <div className="w-[3px] rounded-full bg-primary eq-bar-2" />
                      <div className="w-[3px] rounded-full bg-primary eq-bar-3" />
                    </div>
                  ) : (
                    <span className={`text-xs font-medium ${isActive ? "text-primary" : "text-white/30"}`}>
                      {index + 1}
                    </span>
                  )}
                </div>
              )}
              {/* Equalizer overlay when active + playing */}
              {showCover && song.albumCover && isActive && isPlaying && (
                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                  <div className="flex items-end gap-[2px] h-4 w-5">
                    <div className="w-[3px] rounded-full bg-primary eq-bar-1" />
                    <div className="w-[3px] rounded-full bg-primary eq-bar-2" />
                    <div className="w-[3px] rounded-full bg-primary eq-bar-3" />
                  </div>
                </div>
              )}
            </div>

            {/* Title + artist */}
            <div className="flex-1 min-w-0">
              <p className={`text-sm font-medium truncate ${isActive ? "text-primary" : "text-white"}`}>
                {song.title}
              </p>
              <div className="flex items-center gap-1 mt-0.5">
                {showArtist && (
                  <Link
                    href={`/artists/${song.artistId}`}
                    className="text-xs text-white/45 hover:text-white/70 truncate"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {song.artistName}
                  </Link>
                )}
                {showAlbum && song.albumTitle && (
                  <>
                    <span className="text-white/20 text-xs">·</span>
                    <Link
                      href={`/albums/${song.albumId || ""}`}
                      className="text-xs text-white/35 hover:text-white/60 truncate hidden sm:inline"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {song.albumTitle}
                    </Link>
                  </>
                )}
              </div>
            </div>

            {/* Duration + actions */}
            <div
              className="flex items-center gap-1 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs text-white/35 tabular-nums w-9 text-right hidden sm:block">
                {formatTime(song.duration)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className={`w-8 h-8 opacity-0 group-hover:opacity-100 transition-opacity ${
                  song.liked
                    ? "text-primary opacity-100"
                    : "text-white/40 hover:text-white"
                }`}
                onClick={() => handleLike(song)}
              >
                <Heart className="w-4 h-4" fill={song.liked ? "currentColor" : "none"} />
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-8 h-8 text-white/40 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-48 bg-[#1a1a1a] border-white/10 text-white"
                >
                  <DropdownMenuItem
                    className="hover:bg-white/8 focus:bg-white/8 cursor-pointer"
                    onClick={() => addToQueue(song)}
                  >
                    Agregar a la cola
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    className="hover:bg-white/8 focus:bg-white/8 cursor-pointer"
                    onClick={() => handleLike(song)}
                  >
                    {song.liked ? "Quitar de Me gusta" : "Me gusta"}
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link
                      href={`/artists/${song.artistId}`}
                      className="hover:bg-white/8 focus:bg-white/8 cursor-pointer"
                    >
                      Ir al artista
                    </Link>
                  </DropdownMenuItem>
                  {song.albumId && (
                    <DropdownMenuItem asChild>
                      <Link
                        href={`/albums/${song.albumId}`}
                        className="hover:bg-white/8 focus:bg-white/8 cursor-pointer"
                      >
                        Ir al album
                      </Link>
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        );
      })}
    </div>
  );
}
