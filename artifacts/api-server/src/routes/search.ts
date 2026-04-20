import { Router, type IRouter } from "express";
import { eq, ilike, or, sql, desc } from "drizzle-orm";
import { db, songsTable, artistsTable, albumsTable } from "@workspace/db";
import { SearchQueryParams, SearchResponse } from "@workspace/api-zod";
import { serializeRows } from "../lib/serialize";

const router: IRouter = Router();

router.get("/search", async (req, res): Promise<void> => {
  const parsed = SearchQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { q } = parsed.data;
  const searchPattern = `%${q}%`;

  const allSongs = await db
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
    .where(
      or(
        ilike(songsTable.title, searchPattern),
        ilike(artistsTable.name, searchPattern)
      )
    )
    .orderBy(desc(songsTable.playCount))
    .limit(30);

  // Prioritize title matches over artist-name matches
  const qLower = q.toLowerCase();
  const titleMatches = allSongs.filter(s => s.title?.toLowerCase().includes(qLower));
  const artistOnlyMatches = allSongs.filter(s => !s.title?.toLowerCase().includes(qLower));
  const songs = [...titleMatches, ...artistOnlyMatches].slice(0, 10);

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
    .where(
      or(
        ilike(albumsTable.title, searchPattern),
        ilike(artistsTable.name, searchPattern)
      )
    )
    .limit(6);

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
    .where(ilike(artistsTable.name, searchPattern))
    .limit(6);

  res.json(SearchResponse.parse({ songs: serializeRows(songs), albums: serializeRows(albums), artists: serializeRows(artists) }));
});

export default router;
