import React from "react";
import { Link } from "wouter";
import { Play, ChevronRight } from "lucide-react";
import {
  useGetFeaturedContent,
  useGetTrendingSongs,
  useGetNewReleases
} from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

function SectionHeader({ title, href }: { title: string; href?: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="text-base md:text-lg font-bold text-white">{title}</h2>
      {href && (
        <Link
          href={href}
          className="text-xs text-white/50 hover:text-white flex items-center gap-0.5 transition-colors"
        >
          Ver todo <ChevronRight className="w-3.5 h-3.5" />
        </Link>
      )}
    </div>
  );
}

function SongRow({
  song,
  index,
  isActive,
  isPlaying,
  onClick,
}: {
  song: any;
  index: number;
  isActive: boolean;
  isPlaying: boolean;
  onClick: () => void;
}) {
  return (
    <div
      className={`yt-row group ${isActive ? "active" : ""}`}
      onClick={onClick}
    >
      <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 shadow-sm">
        {song.albumCover ? (
          <img src={song.albumCover} alt={song.title} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full bg-white/8 flex items-center justify-center">
            <span className="text-white/25 text-[10px]">{index + 1}</span>
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className={`text-sm font-medium truncate ${isActive ? "text-primary" : "text-white"}`}>
          {song.title}
        </p>
        <p className="text-xs text-white/45 truncate mt-0.5">
          {song.artistName}
          {song.albumTitle ? ` · ${song.albumTitle}` : ""}
        </p>
      </div>
      <div className="shrink-0 flex items-center gap-2">
        {isActive && isPlaying ? (
          <div className="flex items-end gap-[2px] h-4 w-5">
            <div className="w-[3px] rounded-full bg-primary eq-bar-1" style={{ height: 8 }} />
            <div className="w-[3px] rounded-full bg-primary eq-bar-2" style={{ height: 12 }} />
            <div className="w-[3px] rounded-full bg-primary eq-bar-3" style={{ height: 6 }} />
          </div>
        ) : (
          <Play className="w-3.5 h-3.5 text-white/25 opacity-0 group-hover:opacity-100 transition-opacity fill-current" />
        )}
      </div>
    </div>
  );
}

function AlbumCard({ album }: { album: any }) {
  return (
    <Link
      href={`/albums/${album.id}`}
      className="group flex-shrink-0 w-36 md:w-44"
    >
      <div className="w-full aspect-square rounded-xl overflow-hidden mb-2 shadow-lg glass-card">
        {album.coverUrl || album.albumCover ? (
          <img
            src={album.coverUrl || album.albumCover}
            alt={album.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
          />
        ) : (
          <div className="w-full h-full bg-white/5 flex items-center justify-center">
            <span className="text-white/20 text-xs">Album</span>
          </div>
        )}
      </div>
      <p className="text-xs font-semibold text-white truncate">{album.title}</p>
      {album.artistName && (
        <p className="text-[11px] text-white/45 truncate mt-0.5">{album.artistName}</p>
      )}
    </Link>
  );
}

function ArtistCard({ artist }: { artist: any }) {
  return (
    <Link
      href={`/artists/${artist.id}`}
      className="group flex-shrink-0 w-28 md:w-36 flex flex-col items-center text-center"
    >
      <div className="w-full aspect-square rounded-full overflow-hidden mb-2 shadow-lg ring-1 ring-white/10 group-hover:ring-primary/40 transition-all">
        {artist.imageUrl ? (
          <img
            src={artist.imageUrl}
            alt={artist.name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
          />
        ) : (
          <div className="w-full h-full bg-white/5 flex items-center justify-center">
            <span className="text-white/20 text-xs">{artist.name?.[0]}</span>
          </div>
        )}
      </div>
      <p className="text-xs font-semibold text-white truncate w-full">{artist.name}</p>
      <p className="text-[11px] text-white/40 mt-0.5">Artista</p>
    </Link>
  );
}

function SkeletonSection({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-1">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-2 py-2.5">
          <Skeleton className="w-11 h-11 rounded-lg bg-white/5 shrink-0" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-3.5 w-3/4 rounded bg-white/5" />
            <Skeleton className="h-2.5 w-1/2 rounded bg-white/5" />
          </div>
        </div>
      ))}
    </div>
  );
}

function SkeletonCards({ count = 5 }: { count?: number }) {
  return (
    <div className="flex gap-3">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="flex-shrink-0 w-36 md:w-44 space-y-2">
          <Skeleton className="w-full aspect-square rounded-xl bg-white/5" />
          <Skeleton className="h-3 w-3/4 rounded bg-white/5" />
          <Skeleton className="h-2.5 w-1/2 rounded bg-white/5" />
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const { data: featured, isLoading: isLoadingFeatured } = useGetFeaturedContent();
  const { data: trending, isLoading: isLoadingTrending } = useGetTrendingSongs();
  const { data: newReleases, isLoading: isLoadingNewReleases } = useGetNewReleases();
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayer();

  const handlePlay = (song: any, queue: any[]) => {
    if (currentSong?.id === song.id) {
      togglePlayPause();
    } else {
      playSong(song, queue);
    }
  };

  const topTrending = trending?.slice(0, 5) ?? [];
  const moreTrending = trending?.slice(5, 10) ?? [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="pb-4 md:pb-8 pt-0"
    >
      {/* Mobile logo header */}
      <div className="md:hidden flex items-center justify-between px-4 h-14 shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-primary/20 flex items-center justify-center">
            <span className="text-primary font-bold text-sm">S</span>
          </div>
          <span className="text-sm font-bold text-white tracking-tight">SoundWave</span>
        </div>
        <Link href="/search">
          <Button variant="ghost" size="icon" className="text-white/60 hover:text-white">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" />
            </svg>
          </Button>
        </Link>
      </div>

      {/* Hero feature (desktop) */}
      {featured?.featuredAlbums?.[0] && (
        <div className="hidden md:block mx-6 mt-6 mb-8">
          <div
            className="relative overflow-hidden rounded-2xl"
            style={{
              background: "linear-gradient(135deg, rgba(168,85,247,0.25) 0%, rgba(15,15,15,0) 70%)",
              border: "1px solid rgba(255,255,255,0.07)",
            }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent pointer-events-none" />
            <div className="relative flex items-center gap-6 p-6">
              <div className="w-32 h-32 rounded-xl overflow-hidden shadow-2xl shrink-0">
                {featured.featuredAlbums[0].coverUrl ? (
                  <img
                    src={featured.featuredAlbums[0].coverUrl}
                    alt={featured.featuredAlbums[0].title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-white/5" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-primary font-semibold uppercase tracking-widest mb-1">Destacado</p>
                <h1 className="text-2xl font-black text-white truncate">{featured.featuredAlbums[0].title}</h1>
                <p className="text-white/60 text-sm mt-1">{featured.featuredAlbums[0].artistName}</p>
                <div className="flex items-center gap-3 mt-4">
                  <Button
                    asChild
                    size="sm"
                    className="rounded-full px-5 bg-primary hover:bg-primary/90 text-white font-semibold"
                  >
                    <Link href={`/albums/${featured.featuredAlbums[0].id}`}>
                      <Play className="w-3.5 h-3.5 mr-1.5 fill-current" />
                      Escuchar
                    </Link>
                  </Button>
                  <Button
                    asChild
                    size="sm"
                    variant="ghost"
                    className="rounded-full px-5 text-white/70 hover:text-white hover:bg-white/8"
                  >
                    <Link href={`/artists/${featured.featuredAlbums[0].artistId}`}>Ver artista</Link>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-8 px-4 md:px-6">
        {/* Seleccion rapida */}
        <section>
          <SectionHeader title="Seleccion rapida" />
          {isLoadingTrending ? (
            <SkeletonSection rows={5} />
          ) : (
            <div className="rounded-xl overflow-hidden glass-card">
              {topTrending.map((song, i) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={i}
                  isActive={currentSong?.id === song.id}
                  isPlaying={isPlaying}
                  onClick={() => handlePlay(song, topTrending)}
                />
              ))}
            </div>
          )}
        </section>

        {/* Nuevos lanzamientos */}
        <section>
          <SectionHeader title="Nuevos lanzamientos" href="/albums" />
          {isLoadingNewReleases ? (
            <SkeletonCards />
          ) : (
            <div className="scroll-x-snap">
              {newReleases?.map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          )}
        </section>

        {/* Canciones del momento */}
        {moreTrending.length > 0 && (
          <section>
            <SectionHeader title="Canciones del momento" />
            <div className="rounded-xl overflow-hidden glass-card">
              {moreTrending.map((song, i) => (
                <SongRow
                  key={song.id}
                  song={song}
                  index={i}
                  isActive={currentSong?.id === song.id}
                  isPlaying={isPlaying}
                  onClick={() => handlePlay(song, moreTrending)}
                />
              ))}
            </div>
          </section>
        )}

        {/* Artistas destacados */}
        <section>
          <SectionHeader title="Artistas destacados" href="/artists" />
          {isLoadingFeatured ? (
            <div className="flex gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-28 space-y-2 flex flex-col items-center">
                  <Skeleton className="w-full aspect-square rounded-full bg-white/5" />
                  <Skeleton className="h-3 w-20 rounded bg-white/5" />
                </div>
              ))}
            </div>
          ) : (
            <div className="scroll-x-snap pb-2">
              {featured?.featuredArtists?.slice(0, 10).map((artist) => (
                <ArtistCard key={artist.id} artist={artist} />
              ))}
            </div>
          )}
        </section>

        {/* Albums destacados (si hay mas) */}
        {featured?.featuredAlbums && featured.featuredAlbums.length > 1 && (
          <section>
            <SectionHeader title="Albums destacados" href="/albums" />
            <div className="scroll-x-snap">
              {featured.featuredAlbums.slice(1).map((album) => (
                <AlbumCard key={album.id} album={album} />
              ))}
            </div>
          </section>
        )}
      </div>
    </motion.div>
  );
}
