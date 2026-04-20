import { Router, type IRouter } from "express";
import { eq, sql } from "drizzle-orm";
import { db, playlistsTable, playlistSongsTable, songsTable, artistsTable, albumsTable } from "@workspace/db";
import {
  GetPlaylistParams,
  CreatePlaylistBody,
  UpdatePlaylistBody,
  UpdatePlaylistParams,
  DeletePlaylistParams,
  AddSongToPlaylistParams,
  AddSongToPlaylistBody,
  RemoveSongFromPlaylistParams,
  ListPlaylistsResponse,
  GetPlaylistResponse,
  UpdatePlaylistResponse,
  AddSongToPlaylistResponse,
} from "@workspace/api-zod";
import { serializeRows, serializeRow } from "../lib/serialize";

const router: IRouter = Router();

router.get("/playlists", async (_req, res): Promise<void> => {
  const playlists = await db
    .select({
      id: playlistsTable.id,
      name: playlistsTable.name,
      description: playlistsTable.description,
      coverUrl: playlistsTable.coverUrl,
      createdAt: playlistsTable.createdAt,
      songCount: sql<number>`(select count(*) from playlist_songs where playlist_songs.playlist_id = ${playlistsTable.id})::int`,
    })
    .from(playlistsTable);

  res.json(ListPlaylistsResponse.parse(serializeRows(playlists)));
});

router.post("/playlists", async (req, res): Promise<void> => {
  const body = CreatePlaylistBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [playlist] = await db
    .insert(playlistsTable)
    .values({ name: body.data.name, description: body.data.description })
    .returning();

  res.status(201).json(GetPlaylistResponse.parse({ ...serializeRow(playlist), songCount: 0, songs: [] }));
});

router.get("/playlists/:id", async (req, res): Promise<void> => {
  const params = GetPlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [playlist] = await db
    .select({
      id: playlistsTable.id,
      name: playlistsTable.name,
      description: playlistsTable.description,
      coverUrl: playlistsTable.coverUrl,
      createdAt: playlistsTable.createdAt,
      songCount: sql<number>`(select count(*) from playlist_songs where playlist_songs.playlist_id = ${playlistsTable.id})::int`,
    })
    .from(playlistsTable)
    .where(eq(playlistsTable.id, params.data.id));

  if (!playlist) {
    res.status(404).json({ error: "Playlist not found" });
    return;
  }

  const songs = await db
    .select({
      id: songsTable.id,
      title: songsTable.title,
      artistId: songsTable.artistId,
      artistName: artistsTable.name,
      albumId: songsTable.albumId,
      albumTitle: albumsTable.title,
      albumCover: albumsTable.coverUrl,
      duration: songsTable.duration,
      genre: songsTable.genre,
      playCount: songsTable.playCount,
      liked: songsTable.liked,
      trackNumber: songsTable.trackNumber,
      audioUrl: songsTable.audioUrl,
      createdAt: songsTable.createdAt,
    })
    .from(playlistSongsTable)
    .innerJoin(songsTable, eq(playlistSongsTable.songId, songsTable.id))
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id))
    .where(eq(playlistSongsTable.playlistId, params.data.id));

  res.json(GetPlaylistResponse.parse({ ...serializeRow(playlist), songs: serializeRows(songs) }));
});

router.put("/playlists/:id", async (req, res): Promise<void> => {
  const params = UpdatePlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = UpdatePlaylistBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [playlist] = await db
    .update(playlistsTable)
    .set({ ...(body.data.name && { name: body.data.name }), ...(body.data.description !== undefined && { description: body.data.description }) })
    .where(eq(playlistsTable.id, params.data.id))
    .returning();

  if (!playlist) {
    res.status(404).json({ error: "Playlist not found" });
    return;
  }

  const songCount = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(playlistSongsTable)
    .where(eq(playlistSongsTable.playlistId, params.data.id));

  res.json(UpdatePlaylistResponse.parse({ ...serializeRow(playlist), songCount: songCount[0]?.count ?? 0 }));
});

router.delete("/playlists/:id", async (req, res): Promise<void> => {
  const params = DeletePlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(playlistsTable)
    .where(eq(playlistsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Playlist not found" });
    return;
  }

  res.sendStatus(204);
});

router.post("/playlists/:id/songs", async (req, res): Promise<void> => {
  const params = AddSongToPlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = AddSongToPlaylistBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  await db
    .insert(playlistSongsTable)
    .values({ playlistId: params.data.id, songId: body.data.songId })
    .onConflictDoNothing();

  res.json(AddSongToPlaylistResponse.parse({ message: "Song added to playlist" }));
});

router.delete("/playlists/:id/songs/:songId", async (req, res): Promise<void> => {
  const params = RemoveSongFromPlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db
    .delete(playlistSongsTable)
    .where(
      eq(playlistSongsTable.playlistId, params.data.id)
    );

  res.sendStatus(204);
});

export default router;
