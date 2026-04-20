import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, artistsTable, albumsTable, songsTable } from "@workspace/db";
import {
  ListArtistsQueryParams,
  GetArtistParams,
  ListArtistsResponse,
  GetArtistResponse,
} from "@workspace/api-zod";
import { serializeRows, serializeRow } from "../lib/serialize";

const router: IRouter = Router();

router.get("/artists", async (req, res): Promise<void> => {
  const parsed = ListArtistsQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { limit, offset } = parsed.data;

  const artists = await db
    .select({
      id: artistsTable.id,
      name: artistsTable.name,
      bio: artistsTable.bio,
      imageUrl: artistsTable.imageUrl,
      genre: artistsTable.genre,
      monthlyListeners: artistsTable.monthlyListeners,
      albumCount: sql<number>`(select count(*) from albums where albums.artist_id = ${artistsTable.id})::int`,
      songCount: sql<number>`(select count(*) from songs where songs.artist_id = ${artistsTable.id})::int`,
    })
    .from(artistsTable)
    .orderBy(desc(artistsTable.monthlyListeners))
    .limit(limit)
    .offset(offset);

  res.json(ListArtistsResponse.parse(serializeRows(artists)));
});

router.get("/artists/:id", async (req, res): Promise<void> => {
  const params = GetArtistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [artist] = await db
    .select({
      id: artistsTable.id,
      name: artistsTable.name,
      bio: artistsTable.bio,
      imageUrl: artistsTable.imageUrl,
      genre: artistsTable.genre,
      monthlyListeners: artistsTable.monthlyListeners,
      albumCount: sql<number>`(select count(*) from albums where albums.artist_id = ${artistsTable.id})::int`,
      songCount: sql<number>`(select count(*) from songs where songs.artist_id = ${artistsTable.id})::int`,
    })
    .from(artistsTable)
    .where(eq(artistsTable.id, params.data.id));

  if (!artist) {
    res.status(404).json({ error: "Artist not found" });
    return;
  }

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
    .where(eq(albumsTable.artistId, params.data.id))
    .orderBy(desc(albumsTable.releaseYear));

  const topSongs = await db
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
    .where(eq(songsTable.artistId, params.data.id))
    .orderBy(desc(songsTable.playCount))
    .limit(5);

  res.json(GetArtistResponse.parse({ ...serializeRow(artist), albums: serializeRows(albums), topSongs: serializeRows(topSongs) }));
});

export default router;
