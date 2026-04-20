import React from "react";
import { useLocation } from "wouter";
import { useListAlbums } from "@workspace/api-client-react";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function Albums() {
  const [location] = useLocation();
  const searchParams = new URLSearchParams(window.location.search);
  const genreFilter = searchParams.get("genre") || undefined;
  
  const { data: albums, isLoading } = useListAlbums();
  
  // Client-side filtering for simplicity since the generated hook signature for useListAlbums 
  // might not expose genre directly in the type even if backend supports it.
  const filteredAlbums = genreFilter 
    ? albums?.filter(a => a.genre.toLowerCase() === genreFilter.toLowerCase())
    : albums;

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-foreground">
            {genreFilter ? `${genreFilter} Albums` : 'All Albums'}
          </h1>
          <p className="text-muted-foreground mt-2">
            Discover {genreFilter ? `the best ${genreFilter}` : 'new and classic'} releases
          </p>
        </div>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-4"
      >
        {isLoading ? (
          <CardGrid>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-md bg-muted" />
                <Skeleton className="h-4 w-3/4 bg-muted" />
                <Skeleton className="h-3 w-1/2 bg-muted" />
              </div>
            ))}
          </CardGrid>
        ) : filteredAlbums && filteredAlbums.length > 0 ? (
          <CardGrid>
            {filteredAlbums.map((album) => (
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
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <h3 className="text-lg font-medium text-foreground mb-2">No albums found</h3>
            <p className="text-sm">Check back later for more music.</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
