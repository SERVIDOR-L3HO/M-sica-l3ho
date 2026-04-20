import { Router, type IRouter } from "express";
import { eq, ilike, or, desc, sql } from "drizzle-orm";
import { db, songsTable, artistsTable, albumsTable } from "@workspace/db";
import {
  ListSongsQueryParams,
  GetSongParams,
  LikeSongParams,
  LikeSongBody,
  LikeSongResponse,
  ListSongsResponse,
  GetSongResponse,
  GetLikedSongsResponse,
} from "@workspace/api-zod";
import { serializeRows, serializeRow } from "../lib/serialize";

const router: IRouter = Router();

const songWithDetails = async (conditions?: Parameters<typeof db.select>[0]) => {
  const rows = await db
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
    .from(songsTable)
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id));
  return rows;
};

router.get("/songs", async (req, res): Promise<void> => {
  const parsed = ListSongsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit, offset, genre, artistId, albumId } = parsed.data;

  let query = db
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
    .from(songsTable)
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id))
    .$dynamic();

  if (genre) {
    query = query.where(eq(songsTable.genre, genre));
  }
  if (artistId) {
    query = query.where(eq(songsTable.artistId, artistId));
  }
  if (albumId) {
    query = query.where(eq(songsTable.albumId, albumId));
  }

  const songs = await query
    .orderBy(desc(songsTable.playCount))
    .limit(limit)
    .offset(offset);

  res.json(ListSongsResponse.parse(serializeRows(songs)));
});

router.get("/songs/liked", async (_req, res): Promise<void> => {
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
    .from(songsTable)
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id))
    .where(eq(songsTable.liked, true));

  res.json(GetLikedSongsResponse.parse(serializeRows(songs)));
});

router.get("/songs/:id", async (req, res): Promise<void> => {
  const params = GetSongParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [song] = await db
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
    .from(songsTable)
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id))
    .where(eq(songsTable.id, params.data.id));

  if (!song) {
    res.status(404).json({ error: "Song not found" });
    return;
  }

  res.json(GetSongResponse.parse(serializeRow(song)));
});

router.post("/songs/:id/like", async (req, res): Promise<void> => {
  const params = LikeSongParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const body = LikeSongBody.safeParse(req.body);
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }

  const [updated] = await db
    .update(songsTable)
    .set({ liked: body.data.liked })
    .where(eq(songsTable.id, params.data.id))
    .returning({ id: songsTable.id, liked: songsTable.liked });

  if (!updated) {
    res.status(404).json({ error: "Song not found" });
    return;
  }

  res.json(LikeSongResponse.parse({ liked: updated.liked, songId: updated.id }));
});

export default router;
