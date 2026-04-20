import React, { useState } from "react";
import { useRoute, useLocation } from "wouter";
import { Play, Pause, MoreHorizontal, Edit2, Trash2 } from "lucide-react";
import { 
  useGetPlaylist, 
  useUpdatePlaylist, 
  useDeletePlaylist,
  getGetPlaylistQueryKey,
  getListPlaylistsQueryKey
} from "@workspace/api-client-react";
import { usePlayer } from "@/contexts/player-context";
import { useQueryClient } from "@tanstack/react-query";
import { SongList } from "@/components/song-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { motion } from "framer-motion";

export default function PlaylistDetail() {
  const [, params] = useRoute("/playlists/:id");
  const playlistId = params?.id ? parseInt(params.id) : 0;
  const [, setLocation] = useLocation();
  
  const { data: playlist, isLoading } = useGetPlaylist(playlistId, {
    query: { enabled: !!playlistId }
  });
  
  const updatePlaylist = useUpdatePlaylist();
  const deletePlaylist = useDeletePlaylist();
  const queryClient = useQueryClient();
  const { currentSong, isPlaying, playSong, togglePlayPause } = usePlayer();

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");

  const handleEditClick = () => {
    if (playlist) {
      setName(playlist.name);
      setDescription(playlist.description || "");
      setEditOpen(true);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    updatePlaylist.mutate({
      id: playlistId,
      data: { name, description }
    }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetPlaylistQueryKey(playlistId) });
        queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
        toast.success("Playlist updated");
        setEditOpen(false);
      },
      onError: () => toast.error("Failed to update playlist")
    });
  };

  const handleDelete = () => {
    deletePlaylist.mutate({ id: playlistId }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListPlaylistsQueryKey() });
        toast.success("Playlist deleted");
        setLocation("/playlists");
      },
      onError: () => toast.error("Failed to delete playlist")
    });
  };

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 pb-28 max-w-6xl mx-auto space-y-8">
        <div className="flex flex-col md:flex-row gap-8 items-end">
          <Skeleton className="w-48 h-48 md:w-64 md:h-64 rounded-xl shrink-0" />
          <div className="space-y-4 w-full">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-6 w-1/2" />
          </div>
        </div>
        <div className="space-y-4 pt-8">
          <Skeleton className="h-10 w-32" />
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      </div>
    );
  }

  if (!playlist) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-muted-foreground">
          <h2 className="text-2xl font-bold text-foreground mb-2">Playlist not found</h2>
          <p>The playlist you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  // Playlist might be playing if the current song is in this playlist
  // A perfect check would need the queue context to know *where* it's playing from
  const isPlaylistPlaying = playlist.songs?.some(s => s.id === currentSong?.id) && isPlaying;
  
  const handlePlayPlaylist = () => {
    if (isPlaylistPlaying) {
      togglePlayPause();
    } else if (playlist.songs?.length > 0) {
      playSong(playlist.songs[0], playlist.songs);
    }
  };

  const totalDuration = playlist.songs?.reduce((acc, song) => acc + song.duration, 0) || 0;
  const hours = Math.floor(totalDuration / 3600);
  const minutes = Math.floor((totalDuration % 3600) / 60);

  return (
    <div className="p-4 md:p-8 pb-28 max-w-6xl mx-auto space-y-8 relative">
      <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-b from-primary/20 to-background -z-10 opacity-50 blur-3xl pointer-events-none" />
      
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col md:flex-row gap-8 items-end"
      >
        <div className="w-48 h-48 md:w-64 md:h-64 shrink-0 shadow-2xl rounded-xl overflow-hidden relative group bg-gradient-to-br from-primary/80 to-accent">
          {playlist.coverUrl ? (
            <img src={playlist.coverUrl} alt={playlist.name} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <span className="text-white/80 font-bold uppercase tracking-widest text-xl">{playlist.name.charAt(0)}</span>
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-2">
          <p className="text-sm font-medium uppercase tracking-widest text-muted-foreground">Playlist</p>
          <h1 className="text-4xl md:text-6xl font-black tracking-tight text-foreground drop-shadow-sm">
            {playlist.name}
          </h1>
          {playlist.description && (
            <p className="text-muted-foreground mt-2 max-w-2xl">{playlist.description}</p>
          )}
          <div className="flex items-center gap-2 mt-2 text-muted-foreground font-medium flex-wrap">
            <span className="text-foreground font-bold">You</span>
            <span>•</span>
            <span>{playlist.songCount} songs, {hours > 0 ? `${hours} hr ` : ''}{minutes} min</span>
          </div>
        </div>
      </motion.div>

      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="pt-6"
      >
        <div className="flex items-center gap-6 mb-8">
          <Button 
            size="icon" 
            className="w-14 h-14 rounded-full bg-primary hover:bg-primary/90 text-primary-foreground shadow-lg hover:scale-105 active:scale-95 transition-all"
            onClick={handlePlayPlaylist}
            disabled={!playlist.songs || playlist.songs.length === 0}
          >
            {isPlaylistPlaying ? (
              <Pause className="w-6 h-6 fill-current" />
            ) : (
              <Play className="w-6 h-6 fill-current ml-1" />
            )}
          </Button>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="w-10 h-10 rounded-full text-muted-foreground hover:text-foreground">
                <MoreHorizontal className="w-6 h-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-48">
              <DropdownMenuItem onClick={handleEditClick}>
                <Edit2 className="mr-2 w-4 h-4" />
                Edit details
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => setDeleteOpen(true)} className="text-destructive focus:text-destructive">
                <Trash2 className="mr-2 w-4 h-4" />
                Delete playlist
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>

        <div className="bg-card border border-border/50 rounded-xl p-2 min-h-[300px]">
          {playlist.songs && playlist.songs.length > 0 ? (
            <SongList 
              songs={playlist.songs} 
              contextQueue={playlist.songs}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <div className="text-muted-foreground mb-4">
                <h3 className="text-lg font-medium text-foreground mb-1">Let's find some music for your playlist</h3>
                <p className="text-sm">Search for songs to add to your collection.</p>
              </div>
              <Button variant="outline" onClick={() => setLocation("/search")}>Find songs</Button>
            </div>
          )}
        </div>
      </motion.div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Details</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSave} className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium">Name</label>
              <Input
                id="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Playlist name"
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
              <Button type="button" variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={!name.trim() || updatePlaylist.isPending}>
                {updatePlaylist.isPending ? "Saving..." : "Save"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {playlist.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete your playlist.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => { e.preventDefault(); handleDelete(); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={deletePlaylist.isPending}
            >
              {deletePlaylist.isPending ? "Deleting..." : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
