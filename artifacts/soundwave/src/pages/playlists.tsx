import React, { useState } from "react";
import { Link } from "wouter";
import { PlusCircle, ListMusic } from "lucide-react";
import { useListPlaylists, useCreatePlaylist, getListPlaylistsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { CardGrid, ItemCard } from "@/components/card-grid";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { motion } from "framer-motion";

export default function Playlists() {
  const { data: playlists, isLoading } = useListPlaylists();
  const createPlaylist = useCreatePlaylist();
  const queryClient = useQueryClient();
  
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    createPlaylist.mutate({
      data: { name, description }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
        toast.success("Playlist created");
        setOpen(false);
        setName("");
        setDescription("");
      },
      onError: () => {
        toast.error("Failed to create playlist");
      }
    });
  };

  return (
    <div className="p-4 md:p-8 pb-28 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border/50 pb-6">
        <div>
          <h1 className="text-4xl font-black tracking-tight text-foreground">
            Your Playlists
          </h1>
          <p className="text-muted-foreground mt-2">
            Curate your own music collection
          </p>
        </div>
        
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button className="shrink-0 gap-2">
              <PlusCircle className="w-4 h-4" />
              Create Playlist
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Create Playlist</DialogTitle>
              <DialogDescription>
                Give your new playlist a name and optional description.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreate} className="space-y-4 py-4">
              <div className="space-y-2">
                <label htmlFor="name" className="text-sm font-medium">Name</label>
                <Input
                  id="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="My Awesome Playlist"
                  autoFocus
                />
              </div>
              <div className="space-y-2">
                <label htmlFor="description" className="text-sm font-medium">Description</label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional description..."
                  rows={3}
                />
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" disabled={!name.trim() || createPlaylist.isPending}>
                  {createPlaylist.isPending ? "Creating..." : "Create"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-4"
      >
        {isLoading ? (
          <CardGrid>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="aspect-square rounded-md bg-muted" />
                <Skeleton className="h-4 w-3/4 bg-muted" />
                <Skeleton className="h-3 w-1/2 bg-muted" />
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
            <ListMusic className="w-16 h-16 mx-auto mb-4 opacity-20" />
            <h3 className="text-xl font-medium text-foreground mb-2">No playlists yet</h3>
            <p className="text-sm max-w-sm mx-auto mb-6">
              Create your first playlist and start adding songs from the library or search.
            </p>
            <Button onClick={() => setOpen(true)}>Create Playlist</Button>
          </div>
        )}
      </motion.div>
    </div>
  );
}
