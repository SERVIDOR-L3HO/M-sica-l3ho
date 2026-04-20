import { Router, type IRouter } from "express";
import { eq, desc, sql } from "drizzle-orm";
import { db, songsTable, artistsTable, albumsTable, playlistsTable, playlistSongsTable } from "@workspace/db";
import {
  GetFeaturedContentResponse,
  GetTrendingSongsResponse,
  GetGenresResponse,
  GetNewReleasesResponse,
} from "@workspace/api-zod";
import { serializeRows, serializeRow } from "../lib/serialize";

const router: IRouter = Router();

router.get("/stats/featured", async (_req, res): Promise<void> => {
  const featuredSongs = await db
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
    .orderBy(desc(songsTable.playCount))
    .limit(6);

  const featuredAlbums = await db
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
    .orderBy(desc(albumsTable.releaseYear))
    .limit(6);

  const featuredArtists = await db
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
    .limit(6);

  const featuredPlaylists = await db
    .select({
      id: playlistsTable.id,
      name: playlistsTable.name,
      description: playlistsTable.description,
      coverUrl: playlistsTable.coverUrl,
      createdAt: playlistsTable.createdAt,
      songCount: sql<number>`(select count(*) from playlist_songs where playlist_songs.playlist_id = ${playlistsTable.id})::int`,
    })
    .from(playlistsTable)
    .limit(4);

  res.json(GetFeaturedContentResponse.parse({
    featuredSongs: serializeRows(featuredSongs),
    featuredAlbums: serializeRows(featuredAlbums),
    featuredArtists: serializeRows(featuredArtists),
    featuredPlaylists: serializeRows(featuredPlaylists),
  }));
});

router.get("/stats/trending", async (_req, res): Promise<void> => {
  const trending = await db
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
    .orderBy(desc(songsTable.playCount))
    .limit(20);

  res.json(GetTrendingSongsResponse.parse(serializeRows(trending)));
});

router.get("/stats/genres", async (_req, res): Promise<void> => {
  const genres = await db
    .select({
      genre: songsTable.genre,
      count: sql<number>`count(*)::int`,
      coverUrl: sql<string | null>`(select albums.cover_url from albums inner join songs s2 on s2.album_id = albums.id where s2.genre = songs.genre limit 1)`,
    })
    .from(songsTable)
    .groupBy(songsTable.genre)
    .orderBy(desc(sql`count(*)`));

  res.json(GetGenresResponse.parse(serializeRows(genres)));
});

router.get("/stats/new-releases", async (_req, res): Promise<void> => {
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
    .orderBy(desc(albumsTable.createdAt))
    .limit(8);

  res.json(GetNewReleasesResponse.parse(serializeRows(albums)));
});

export default router;
