import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, albumsTable, artistsTable, songsTable } from "@workspace/db";
import {
  ListAlbumsQueryParams,
  GetAlbumParams,
  ListAlbumsResponse,
  GetAlbumResponse,
} from "@workspace/api-zod";
import { serializeRows, serializeRow } from "../lib/serialize";

const router: IRouter = Router();

router.get("/albums", async (req, res): Promise<void> => {
  const parsed = ListAlbumsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit, offset, artistId } = parsed.data;

  const albums = await db
    .select({
      id: albumsTable.id,
      title: albumsTable.title,
      artistId: albumsTable.artistId,
      artistName: artistsTable.name,
      coverUrl: albumsTable.coverUrl,
      releaseYear: albumsTable.releaseYear,
      genre: albumsTable.genre,
      createdAt: albumsTable.createdAt,
      trackCount: sql<number>`(select count(*) from songs where songs.album_id = ${albumsTable.id})::int`,
    })
    .from(albumsTable)
    .leftJoin(artistsTable, eq(albumsTable.artistId, artistsTable.id))
    .where(artistId ? eq(albumsTable.artistId, artistId) : undefined)
    .orderBy(desc(albumsTable.releaseYear))
    .limit(limit)
    .offset(offset);

  res.json(ListAlbumsResponse.parse(serializeRows(albums)));
});

router.get("/albums/:id", async (req, res): Promise<void> => {
  const params = GetAlbumParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [album] = await db
    .select({
      id: albumsTable.id,
      title: albumsTable.title,
      artistId: albumsTable.artistId,
      artistName: artistsTable.name,
      coverUrl: albumsTable.coverUrl,
      releaseYear: albumsTable.releaseYear,
      genre: albumsTable.genre,
      createdAt: albumsTable.createdAt,
      trackCount: sql<number>`(select count(*) from songs where songs.album_id = ${albumsTable.id})::int`,
    })
    .from(albumsTable)
    .leftJoin(artistsTable, eq(albumsTable.artistId, artistsTable.id))
    .where(eq(albumsTable.id, params.data.id));

  if (!album) {
    res.status(404).json({ error: "Album not found" });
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
    .from(songsTable)
    .leftJoin(artistsTable, eq(songsTable.artistId, artistsTable.id))
    .leftJoin(albumsTable, eq(songsTable.albumId, albumsTable.id))
    .where(eq(songsTable.albumId, params.data.id))
    .orderBy(songsTable.trackNumber);

  res.json(GetAlbumResponse.parse({ ...serializeRow(album), songs: serializeRows(songs) }));
});

export default router;
