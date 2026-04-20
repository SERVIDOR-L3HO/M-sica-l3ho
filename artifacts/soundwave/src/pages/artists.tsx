import React from "react";
import { useListArtists } from "@workspace/api-client-react";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "framer-motion";

export default function Artists() {
  const { data: artists, isLoading } = useListArtists();

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-foreground">
            Artists
          </h1>
          <p className="text-muted-foreground mt-2">
            Explore creators from all genres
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
              <div key={i} className="space-y-3 flex flex-col items-center">
                <Skeleton className="aspect-square w-full rounded-full bg-muted" />
                <Skeleton className="h-4 w-3/4 bg-muted mt-2" />
                <Skeleton className="h-3 w-1/2 bg-muted" />
              </div>
            ))}
          </CardGrid>
        ) : artists && artists.length > 0 ? (
          <CardGrid>
            {artists.map((artist) => (
              <ItemCard
                key={artist.id}
                id={artist.id}
                title={artist.name}
                subtitle={`${artist.monthlyListeners.toLocaleString()} listeners`}
                imageUrl={artist.imageUrl}
                href={`/artists/${artist.id}`}
                type="artist"
              />
            ))}
          </CardGrid>
        ) : (
          <div className="text-center py-20 text-muted-foreground">
            <h3 className="text-lg font-medium text-foreground mb-2">No artists found</h3>
            <p className="text-sm">Check back later for more creators.</p>
          </div>
        )}
      </motion.div>
    </div>
  );
}
