import React from "react";
import { Link } from "wouter";
import { Heart, ListMusic } from "lucide-react";
import { useGetLikedSongs, useListPlaylists } from "@workspace/api-client-react";
import { SongList } from "@/components/song-list";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";

export default function Library() {
  const { data: likedSongs, isLoading: isLoadingLiked } = useGetLikedSongs();
  const { data: playlists, isLoading: isLoadingPlaylists } = useListPlaylists();

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="flex items-end gap-6 mb-8">
        <div className="w-32 h-32 rounded-full bg-gradient-to-br from-primary/80 to-accent flex items-center justify-center shadow-lg shrink-0">
          <Heart className="w-12 h-12 text-white" fill="currentColor" />
        </div>
        <div>
          <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground mb-1">Your Library</p>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight text-foreground">
            Liked Songs
          </h1>
          <p className="text-muted-foreground mt-2 font-medium">
            {likedSongs?.length || 0} {likedSongs?.length === 1 ? 'song' : 'songs'}
          </p>
        </div>
      </div>

      <Tabs defaultValue="songs" className="w-full">
        <TabsList className="bg-card border border-border/50 p-1 mb-6">
          <TabsTrigger value="songs" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Songs
          </TabsTrigger>
          <TabsTrigger value="playlists" className="px-6 data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            Playlists
          </TabsTrigger>
        </TabsList>

        <TabsContent value="songs">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-card border border-border/50 rounded-xl overflow-hidden"
          >
            {isLoadingLiked ? (
              <div className="p-4 space-y-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full bg-muted" />
                ))}
              </div>
            ) : likedSongs && likedSongs.length > 0 ? (
              <SongList songs={likedSongs} showCover={true} />
            ) : (
              <div className="text-center py-20 text-muted-foreground">
                <Heart className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-foreground mb-2">Songs you like will appear here</h3>
                <p className="text-sm">Save songs by tapping the heart icon.</p>
                <Link href="/search" className="mt-6 inline-block text-primary hover:underline font-medium">
                  Find songs
                </Link>
              </div>
            )}
          </motion.div>
        </TabsContent>

        <TabsContent value="playlists">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {isLoadingPlaylists ? (
              <CardGrid>
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="space-y-3">
                    <Skeleton className="aspect-square rounded-md bg-muted" />
                    <Skeleton className="h-4 w-3/4 bg-muted" />
                  </div>
                ))}
              </CardGrid>
            ) : playlists && playlists.length > 0 ? (
              <CardGrid>
                {playlists.map((playlist) => (
                  <ItemCard
                    key={playlist.id}
                    id={playlist.id}
                    title={playlist.name}
                    subtitle={`${playlist.songCount} songs`}
                    imageUrl={playlist.coverUrl}
                    href={`/playlists/${playlist.id}`}
                    type="playlist"
                  />
                ))}
              </CardGrid>
            ) : (
              <div className="text-center py-20 text-muted-foreground bg-card border border-border/50 rounded-xl">
                <ListMusic className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <h3 className="text-lg font-medium text-foreground mb-2">Create your first playlist</h3>
                <p className="text-sm">It's easy, we'll help you.</p>
                <Link href="/playlists" className="mt-6 inline-block text-primary hover:underline font-medium">
                  Create Playlist
                </Link>
              </div>
            )}
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
