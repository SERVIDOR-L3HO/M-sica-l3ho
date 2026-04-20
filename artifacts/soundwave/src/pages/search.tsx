import React, { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { Search as SearchIcon, Loader2, Music } from "lucide-react";
import { useSearch, useGetGenres } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Input } from "@/components/ui/input";
import { SongList } from "@/components/song-list";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { motion, AnimatePresence } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

type AutoImportStatus = "idle" | "importing" | "done" | "not_found";

interface SearchResultShape {
  songs: any[];
  albums: any[];
  artists: any[];
}

export default function Search() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [autoStatus, setAutoStatus] = useState<AutoImportStatus>("idle");
  const [autoResults, setAutoResults] = useState<SearchResultShape | null>(null);
  const triedQueriesRef = useRef(new Set<string>());
  const queryClient = useQueryClient();

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(query), 400);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    setAutoStatus("idle");
    setAutoResults(null);
  }, [debouncedQuery]);

  const { data: searchResults, isLoading: isSearching } = useSearch(
    { q: debouncedQuery },
    { query: { enabled: debouncedQuery.length > 1 } }
  );

  const { data: genres, isLoading: isLoadingGenres } = useGetGenres();

  const qLower = debouncedQuery.toLowerCase();

  const hasSongTitleMatch = (searchResults?.songs ?? []).some(
    (s: any) => s.title?.toLowerCase().includes(qLower)
  );

  const hasCloseArtistMatch = (searchResults?.artists ?? []).some(
    (a: any) => {
      const aName = a.name?.toLowerCase() ?? "";
      return aName.startsWith(qLower) || qLower.length / aName.length > 0.65;
    }
  );

  const hasLocalResults =
    (searchResults?.songs?.length ?? 0) +
    (searchResults?.artists?.length ?? 0) +
    (searchResults?.albums?.length ?? 0) > 0;

  const shouldAutoImport = !hasLocalResults || (!hasSongTitleMatch && !hasCloseArtistMatch);

  useEffect(() => {
    if (!debouncedQuery || debouncedQuery.length < 2) return;
    if (isSearching) return;
    if (!shouldAutoImport) return;
    if (autoStatus !== "idle") return;
    if (triedQueriesRef.current.has(debouncedQuery)) return;

    triedQueriesRef.current.add(debouncedQuery);
    setAutoStatus("importing");

    fetch(`/api/scrape/auto-search?q=${encodeURIComponent(debouncedQuery)}`)
      .then(r => r.json())
      .then((data: SearchResultShape & { imported?: boolean; source?: string; artistMismatch?: boolean; error?: string }) => {
        if (data.songs?.length > 0 || data.artists?.length > 0) {
          setAutoResults({ ...data, _source: data.source, _artistMismatch: data.artistMismatch } as any);
          setAutoStatus("done");
          queryClient.invalidateQueries({ queryKey: ["search"] });
        } else {
          setAutoStatus("not_found");
        }
      })
      .catch(() => setAutoStatus("not_found"));
  }, [debouncedQuery, isSearching, hasLocalResults, autoStatus]);

  const localResultsShape: SearchResultShape | null = searchResults && hasLocalResults
    ? { songs: searchResults.songs ?? [], albums: searchResults.albums ?? [], artists: searchResults.artists ?? [] }
    : null;

  const displayResults: SearchResultShape | null = (() => {
    if (!localResultsShape && !autoResults) return null;
    if (!autoResults) return localResultsShape;
    if (!localResultsShape) return autoResults;
    const seenSongIds = new Set(autoResults.songs.map((s: any) => s.id));
    const seenArtistIds = new Set(autoResults.artists.map((a: any) => a.id));
    const seenAlbumIds = new Set(autoResults.albums.map((a: any) => a.id));
    return {
      songs: [
        ...autoResults.songs,
        ...localResultsShape.songs.filter((s: any) => !seenSongIds.has(s.id)),
      ],
      artists: [
        ...autoResults.artists,
        ...localResultsShape.artists.filter((a: any) => !seenArtistIds.has(a.id)),
      ],
      albums: [
        ...autoResults.albums,
        ...localResultsShape.albums.filter((a: any) => !seenAlbumIds.has(a.id)),
      ],
    };
  })();

  const showResults = displayResults && (
    (displayResults.songs?.length ?? 0) +
    (displayResults.artists?.length ?? 0) +
    (displayResults.albums?.length ?? 0) > 0
  );

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="sticky top-0 z-10 pt-4 pb-6 bg-background/95 backdrop-blur-md">
        <div className="relative max-w-2xl mx-auto">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Busca artistas o canciones..."
            className="w-full pl-12 h-14 rounded-full bg-card border-border/50 shadow-sm text-lg focus-visible:ring-primary/50"
            autoFocus
          />
        </div>
      </div>

      <AnimatePresence mode="wait">
        {!debouncedQuery ? (
          <motion.div
            key="browse"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-6"
          >
            <h2 className="text-2xl font-bold tracking-tight">Explorar por genero</h2>
            {isLoadingGenres ? (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {Array.from({ length: 8 }).map((_, i) => (
                  <Skeleton key={i} className="aspect-video rounded-xl bg-muted" />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {genres?.map((genre) => {
                  const hue = genre.genre.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360;
                  return (
                    <Link
                      key={genre.genre}
                      href={`/albums?genre=${encodeURIComponent(genre.genre)}`}
                      className="group relative aspect-video rounded-xl overflow-hidden p-4 hover:scale-105 transition-transform duration-300 shadow-sm"
                      style={{ backgroundColor: `hsl(${hue}, 60%, 25%)` }}
                    >
                      <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/40 z-0" />
                      <h3 className="relative z-10 text-white font-bold text-xl drop-shadow-md">{genre.genre}</h3>
                      <div className="absolute bottom-3 right-4 opacity-50 font-mono text-sm mix-blend-overlay">
                        {genre.count}
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : isSearching || autoStatus === "importing" ? (
          <motion.div
            key="loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col items-center justify-center py-24 gap-4 text-muted-foreground"
          >
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
            {autoStatus === "importing" ? (
              <div className="text-center">
                <p className="text-lg font-medium text-foreground">Buscando en musica.com...</p>
                <p className="text-sm mt-1">Importando canciones de "{debouncedQuery}"</p>
              </div>
            ) : (
              <p className="text-lg">Buscando...</p>
            )}
          </motion.div>
        ) : showResults ? (
          <motion.div
            key="results"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="space-y-12"
          >
            {autoStatus === "done" && (
              <div className="flex items-center gap-2 text-sm text-primary bg-primary/10 rounded-lg px-4 py-2 border border-primary/20">
                <Music className="w-4 h-4" />
                <span>
                  {(displayResults as any)?._source === "soundfly"
                    ? "Resultados de Soundfly (catalogo Spotify). Se reproducen via YouTube."
                    : "Canciones importadas desde musica.com. Las encontraras aqui siempre."}
                </span>
              </div>
            )}
            {autoStatus === "done" && (displayResults as any)?._artistMismatch && (
              <div className="flex items-center gap-2 text-sm text-yellow-600 bg-yellow-500/10 rounded-lg px-4 py-2 border border-yellow-500/20">
                <Music className="w-4 h-4" />
                <span>No encontramos exactamente "{debouncedQuery}". Busca por el nombre del artista para mejores resultados.</span>
              </div>
            )}

            {(displayResults?.songs?.length ?? 0) > 0 && (
              <section>
                <h2 className="text-2xl font-bold tracking-tight mb-4">Canciones</h2>
                <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
                  <SongList songs={(displayResults?.songs ?? []).slice(0, 10)} showCover={true} />
                </div>
              </section>
            )}

            {(displayResults?.artists?.length ?? 0) > 0 && (
              <section>
                <h2 className="text-2xl font-bold tracking-tight mb-4">Artistas</h2>
                <CardGrid>
                  {(displayResults?.artists ?? []).slice(0, 6).map((artist: any) => (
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
            )}

            {(displayResults?.albums?.length ?? 0) > 0 && (
              <section>
                <h2 className="text-2xl font-bold tracking-tight mb-4">Albumes</h2>
                <CardGrid>
                  {(displayResults?.albums ?? []).slice(0, 6).map((album: any) => (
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
            )}
          </motion.div>
        ) : autoStatus === "not_found" ? (
          <motion.div
            key="not-found"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 text-muted-foreground"
          >
            <Music className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">No se encontro "{debouncedQuery}"</p>
            <p className="text-sm mt-2">Intenta buscar por nombre del artista (ej: Shakira, Bad Bunny)</p>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
