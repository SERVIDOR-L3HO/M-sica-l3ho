import React, { useState } from "react";
import { Link } from "wouter";
import { Search as SearchIcon } from "lucide-react";
import { useSearch, useGetGenres } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { SongList } from "@/components/song-list";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { motion } from "framer-motion";
import { Skeleton } from "@/components/ui/skeleton";

export default function Search() {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  
  // Custom simple debounce since we don't have use-debounce readily available
  React.useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: searchResults, isLoading: isSearching } = useSearch(
    { q: debouncedQuery }, 
    { query: { enabled: debouncedQuery.length > 0 } }
  );
  
  const { data: genres, isLoading: isLoadingGenres } = useGetGenres();

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="sticky top-0 z-10 pt-4 pb-6 bg-background/95 backdrop-blur-md">
        <div className="relative max-w-2xl mx-auto">
          <SearchIcon className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What do you want to listen to?"
            className="w-full pl-12 h-14 rounded-full bg-card border-border/50 shadow-sm text-lg focus-visible:ring-primary/50"
            autoFocus
          />
        </div>
      </div>

      {!debouncedQuery ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-6"
        >
          <h2 className="text-2xl font-bold tracking-tight">Browse All</h2>
          {isLoadingGenres ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-video rounded-xl bg-muted" />
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {genres?.map((genre, i) => {
                // Generate a consistent hue based on genre name
                const hue = genre.genre.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0) % 360;
                
                return (
                  <Link 
                    key={genre.genre} 
                    href={`/albums?genre=${encodeURIComponent(genre.genre)}`}
                    className="group relative aspect-video rounded-xl overflow-hidden p-4 hover:scale-105 transition-transform duration-300 shadow-sm"
                    style={{ backgroundColor: `hsl(${hue}, 60%, 25%)` }}
                  >
                    <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/40 z-0"></div>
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
      ) : isSearching ? (
        <div className="space-y-12">
          <div className="space-y-4">
            <Skeleton className="h-8 w-48 bg-muted" />
            <Skeleton className="h-48 rounded-xl bg-muted" />
          </div>
        </div>
      ) : searchResults ? (
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="space-y-12"
        >
          {searchResults.songs?.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-4">Songs</h2>
              <div className="bg-card border border-border/50 rounded-xl overflow-hidden">
                <SongList songs={searchResults.songs.slice(0, 5)} showCover={true} />
              </div>
            </section>
          )}

          {searchResults.artists?.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-4">Artists</h2>
              <CardGrid>
                {searchResults.artists.slice(0, 6).map((artist) => (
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

          {searchResults.albums?.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold tracking-tight mb-4">Albums</h2>
              <CardGrid>
                {searchResults.albums.slice(0, 6).map((album) => (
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

          {searchResults.songs.length === 0 && searchResults.artists.length === 0 && searchResults.albums.length === 0 && (
            <div className="text-center py-20 text-muted-foreground">
              <p className="text-lg">No results found for "{debouncedQuery}"</p>
              <p className="text-sm mt-2">Try searching for something else.</p>
            </div>
          )}
        </motion.div>
      ) : null}
    </div>
  );
}
