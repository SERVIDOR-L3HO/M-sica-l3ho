import { Router, type IRouter } from "express";
import { eq, ilike, or, sql, isNotNull } from "drizzle-orm";
import { db, songsTable, artistsTable, albumsTable } from "@workspace/db";
import {
  importArtistData, searchArtist, scrapeLyrics, ImportArtistResult,
  getTopArtistIds, getArtistInfo, importFromPlaylist,
  searchSoundfly, getSoundflyArtistTracks, getYouTubeIdForSong, SoundflyTrack,
} from "../lib/scraper";
import { serializeRows } from "../lib/serialize";

async function saveArtistToDb(data: ImportArtistResult, genre: string, maxSongs: number) {
  let artistId: number;
  const existing = await db.select().from(artistsTable).where(eq(artistsTable.name, data.artist.name)).limit(1);

  if (existing.length > 0) {
    artistId = existing[0].id;
    if (data.artist.imageUrl) {
      await db.update(artistsTable).set({ imageUrl: data.artist.imageUrl }).where(eq(artistsTable.id, artistId));
    }
  } else {
    const [newArtist] = await db.insert(artistsTable).values({
      name: data.artist.name,
      imageUrl: data.artist.imageUrl || undefined,
      genre,
      monthlyListeners: Math.floor(Math.random() * 5000000) + 100000,
    }).returning();
    artistId = newArtist.id;
  }

  let albumId: number | null = null;
  const existingAlbum = await db.select().from(albumsTable).where(eq(albumsTable.artistId, artistId)).limit(1);
  if (existingAlbum.length > 0) {
    albumId = existingAlbum[0].id;
  } else if (data.songs.length > 0) {
    const firstSongWithCover = data.songs.find(s => s.coverUrl);
    const [newAlbum] = await db.insert(albumsTable).values({
      title: `${data.artist.name} - Singles`,
      artistId,
      coverUrl: firstSongWithCover?.coverUrl || undefined,
      releaseYear: new Date().getFullYear(),
      genre,
    }).returning();
    albumId = newAlbum.id;
  }

  const importedSongs: string[] = [];
  const skippedSongs: string[] = [];

  for (let i = 0; i < Math.min(data.songs.length, maxSongs); i++) {
    const song = data.songs[i];
    const existingSong = await db.select().from(songsTable).where(eq(songsTable.title, song.title)).limit(1);
    if (existingSong.length > 0) {
      await db.update(songsTable).set({
        ...(song.lyrics && { lyrics: song.lyrics }),
        ...(song.coverUrl && { coverUrl: song.coverUrl }),
        ...(song.youtubeId && { audioUrl: `yt:${song.youtubeId}` }),
      }).where(eq(songsTable.id, existingSong[0].id));
      skippedSongs.push(song.title);
      continue;
    }
    await db.insert(songsTable).values({
      title: song.title,
      artistId,
      albumId: albumId || undefined,
      duration: Math.floor(Math.random() * 120) + 180,
      genre,
      playCount: Math.floor(Math.random() * 2000000) + 10000,
      trackNumber: i + 1,
      coverUrl: song.coverUrl || undefined,
      lyrics: song.lyrics || undefined,
      audioUrl: song.youtubeId ? `yt:${song.youtubeId}` : undefined,
    });
    importedSongs.push(song.title);
  }

  return { artistId, albumId, importedSongs, skippedSongs };
}

const router: IRouter = Router();

router.post("/scrape/search-artist", async (req, res): Promise<void> => {
  const { name } = req.body;
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "name is required" });
    return;
  }
  try {
    const result = await searchArtist(name.trim());
    if (!result) {
      res.status(404).json({ error: `Artist "${name}" not found on musica.com` });
      return;
    }
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

router.post("/scrape/import", async (req, res): Promise<void> => {
  const { artistName, maxSongs = 10, genre = "Pop" } = req.body;
  if (!artistName || typeof artistName !== "string") {
    res.status(400).json({ error: "artistName is required" });
    return;
  }
  try {
    const data = await importArtistData(artistName.trim(), Math.min(maxSongs, 30));
    const { artistId, importedSongs, skippedSongs } = await saveArtistToDb(data, genre, Math.min(maxSongs, 30));
    res.json({
      artist: data.artist.name,
      artistId,
      imported: importedSongs.length,
      updated: skippedSongs.length,
      importedSongs,
      skippedSongs,
      errors: data.errors,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

async function saveSoundflyTrackToDb(track: SoundflyTrack, genre = "Pop"): Promise<number | null> {
  try {
    // Upsert artist
    let artistId: number;
    const existingArtist = await db.select().from(artistsTable).where(eq(artistsTable.name, track.artistName)).limit(1);
    if (existingArtist.length > 0) {
      artistId = existingArtist[0].id;
      if (track.artistImageUrl && !existingArtist[0].imageUrl) {
        await db.update(artistsTable).set({ imageUrl: track.artistImageUrl }).where(eq(artistsTable.id, artistId));
      }
    } else {
      const [newArtist] = await db.insert(artistsTable).values({
        name: track.artistName,
        genre,
        imageUrl: track.artistImageUrl ?? undefined,
        monthlyListeners: Math.floor(Math.random() * 5000000) + 100000,
      }).returning();
      artistId = newArtist.id;
    }

    // Upsert album
    let albumId: number | null = null;
    if (track.albumName) {
      const existingAlbum = await db.select().from(albumsTable)
        .where(eq(albumsTable.title, track.albumName)).limit(1);
      if (existingAlbum.length > 0) {
        albumId = existingAlbum[0].id;
        if (track.coverUrl && !existingAlbum[0].coverUrl) {
          await db.update(albumsTable).set({ coverUrl: track.coverUrl }).where(eq(albumsTable.id, albumId));
        }
      } else {
        const [newAlbum] = await db.insert(albumsTable).values({
          title: track.albumName,
          artistId,
          coverUrl: track.coverUrl ?? undefined,
          releaseYear: new Date().getFullYear(),
          genre,
        }).returning();
        albumId = newAlbum.id;
      }
    }

    // Check if song already exists
    const existingSong = await db.select().from(songsTable).where(eq(songsTable.title, track.title)).limit(1);
    if (existingSong.length > 0) {
      // Update YouTube ID if we have one and it's missing
      if (track.youtubeId && !existingSong[0].audioUrl) {
        await db.update(songsTable).set({ audioUrl: `yt:${track.youtubeId}`, coverUrl: track.coverUrl ?? undefined }).where(eq(songsTable.id, existingSong[0].id));
      }
      return existingSong[0].id;
    }

    const [newSong] = await db.insert(songsTable).values({
      title: track.title,
      artistId,
      albumId: albumId ?? undefined,
      duration: track.durationMs > 0 ? Math.round(track.durationMs / 1000) : 210,
      genre,
      playCount: track.spotifyPopularity * 1000 + Math.floor(Math.random() * 50000),
      coverUrl: track.coverUrl ?? undefined,
      audioUrl: track.youtubeId ? `yt:${track.youtubeId}` : undefined,
    }).returning();
    return newSong.id;
  } catch {
    return null;
  }
}

function nameSimilarity(a: string, b: string): number {
  const aL = a.toLowerCase().trim();
  const bL = b.toLowerCase().trim();
  if (aL === bL) return 1;
  if (aL.startsWith(bL) || bL.startsWith(aL)) return 0.8;
  const shorter = aL.length < bL.length ? aL : bL;
  const longer = aL.length < bL.length ? bL : aL;
  return shorter.length / longer.length;
}

async function fetchSearchRows(q: string) {
  const searchPattern = `%${q}%`;
  const titlePattern = `%${q}%`;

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
    .where(or(ilike(songsTable.title, searchPattern), ilike(artistsTable.name, searchPattern)))
    .limit(20);

  const qLower = q.toLowerCase();
  const titleMatches = allSongs.filter(s => s.title?.toLowerCase().includes(qLower));
  const artistMatches = allSongs.filter(s => !s.title?.toLowerCase().includes(qLower));
  const songs = [...titleMatches, ...artistMatches].slice(0, 15);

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
    .where(or(ilike(albumsTable.title, titlePattern), ilike(artistsTable.name, searchPattern)))
    .limit(4);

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

  return { songs, albums, artists };
}

router.get("/scrape/auto-search", async (req, res): Promise<void> => {
  const q = String(req.query.q || "").trim();
  if (!q || q.length < 2) {
    res.json({ songs: [], albums: [], artists: [], imported: false });
    return;
  }

  const qLower = q.toLowerCase();

  try {
    // Step 1: Check local DB for exact title matches first
    const localRows = await fetchSearchRows(q);
    const hasTitleMatch = localRows.songs.some(s => s.title?.toLowerCase().includes(qLower));

    if (hasTitleMatch) {
      res.json({ songs: serializeRows(localRows.songs), albums: serializeRows(localRows.albums), artists: serializeRows(localRows.artists), imported: false, titleMatch: true });
      return;
    }

    // Step 2: Check if query closely matches an already-imported artist
    const closeArtistMatch = localRows.artists.find(a => nameSimilarity(a.name, q) > 0.65);
    if (closeArtistMatch) {
      res.json({ songs: serializeRows(localRows.songs), albums: serializeRows(localRows.albums), artists: serializeRows(localRows.artists), imported: false });
      return;
    }

    // Step 3: Search soundfly.es (Spotify data) by song title / artist name
    const soundflyTracks = await searchSoundfly(q, 10);

    if (soundflyTracks.length > 0) {
      // Fetch YouTube IDs in parallel (up to 5 tracks)
      const tracksToProcess = soundflyTracks.slice(0, 8);
      const withYt = await Promise.all(
        tracksToProcess.map(async (track) => {
          if (track.youtubeId) return track;
          const ytId = await getYouTubeIdForSong(track.artistName, track.title).catch(() => null);
          return { ...track, youtubeId: ytId };
        })
      );

      // Save to DB
      await Promise.all(withYt.map(t => saveSoundflyTrackToDb(t, "Pop")));

      const afterRows = await fetchSearchRows(q);
      res.json({
        songs: serializeRows(afterRows.songs),
        albums: serializeRows(afterRows.albums),
        artists: serializeRows(afterRows.artists),
        imported: true,
        source: "soundfly",
        originalQuery: q,
      });
      return;
    }

    // Step 4: Fall back to musica.com artist search
    const data = await importArtistData(q, 8);
    const { artistId } = await saveArtistToDb(data, "Pop", 8);

    const importedArtistName = data.artist?.name ?? "";
    const artistMismatch = nameSimilarity(importedArtistName, q) < 0.6;
    const afterRows = await fetchSearchRows(q);

    res.json({
      songs: serializeRows(afterRows.songs),
      albums: serializeRows(afterRows.albums),
      artists: serializeRows(afterRows.artists),
      imported: true,
      source: "musica",
      artistMismatch,
      importedArtistName,
      originalQuery: q,
    });
  } catch (err: any) {
    res.status(404).json({ songs: [], albums: [], artists: [], imported: false, error: err.message });
  }
});

router.get("/scrape/seed", async (req, res): Promise<void> => {
  const count = await db.select({ c: sql<number>`count(*)::int` }).from(songsTable).where(isNotNull(songsTable.audioUrl));
  const realSongCount = count[0]?.c ?? 0;

  if (realSongCount >= 50) {
    res.json({ message: `Ya hay ${realSongCount} canciones reales. No se necesita seed.`, count: realSongCount });
    return;
  }

  res.json({ message: "Iniciando carga de artistas populares en segundo plano...", currentSongs: realSongCount });

  setImmediate(async () => {
    try {
      const artistIds = await getTopArtistIds(15);
      const genres = ["Pop", "Reggaeton", "Pop Latino", "Pop", "Rock", "Pop", "Latina", "Pop", "Latina", "Pop", "Reggaeton", "Latin Pop", "Pop", "Rock", "Pop"];
      for (let i = 0; i < artistIds.length; i++) {
        const musicaId = artistIds[i];
        const genre = genres[i] || "Pop";
        try {
          const alreadyExists = await db.select({ c: sql<number>`count(*)::int` }).from(artistsTable).where(eq(artistsTable.name, String(musicaId)));
          const artistInfo = await getArtistInfo(musicaId);
          if (!artistInfo.name) continue;
          const existing = await db.select().from(artistsTable).where(eq(artistsTable.name, artistInfo.name)).limit(1);
          if (existing.length > 0) continue;

          const data = await importArtistData(artistInfo.name, 6);
          await saveArtistToDb(data, genre, 6);
          console.log(`[seed] Imported: ${artistInfo.name}`);
          await new Promise(r => setTimeout(r, 500));
        } catch (e: any) {
          console.error(`[seed] Failed artist ${musicaId}: ${e.message}`);
        }
      }
      console.log("[seed] Done seeding top artists.");
    } catch (e: any) {
      console.error("[seed] Error:", e.message);
    }
  });
});

router.get("/scrape/by-genre/:genre", async (req, res): Promise<void> => {
  const genre = req.params.genre;
  const maxSongs = Math.min(parseInt(String(req.query.max || "12")), 20);

  res.json({ message: `Importando novedades de ${genre} en segundo plano...`, genre });

  setImmediate(async () => {
    try {
      const { songs, errors } = await importFromPlaylist(genre, maxSongs);
      for (const song of songs) {
        const existing = await db.select().from(songsTable).where(eq(songsTable.title, song.title)).limit(1);
        if (existing.length > 0) {
          if (song.youtubeId) {
            await db.update(songsTable).set({ audioUrl: `yt:${song.youtubeId}` }).where(eq(songsTable.id, existing[0].id));
          }
          continue;
        }

        let artistId: number;
        const existingArtist = await db.select().from(artistsTable).where(eq(artistsTable.name, song.artistName)).limit(1);
        if (existingArtist.length > 0) {
          artistId = existingArtist[0].id;
        } else {
          const [newArtist] = await db.insert(artistsTable).values({
            name: song.artistName,
            genre,
            monthlyListeners: Math.floor(Math.random() * 2000000) + 50000,
          }).returning();
          artistId = newArtist.id;
        }

        let albumId: number | null = null;
        const existingAlbum = await db.select().from(albumsTable).where(eq(albumsTable.artistId, artistId)).limit(1);
        if (existingAlbum.length > 0) {
          albumId = existingAlbum[0].id;
        } else {
          const [newAlbum] = await db.insert(albumsTable).values({
            title: `${song.artistName} - Singles`,
            artistId,
            coverUrl: song.coverUrl || undefined,
            releaseYear: new Date().getFullYear(),
            genre,
          }).returning();
          albumId = newAlbum.id;
        }

        await db.insert(songsTable).values({
          title: song.title,
          artistId,
          albumId: albumId || undefined,
          duration: Math.floor(Math.random() * 120) + 180,
          genre,
          playCount: Math.floor(Math.random() * 500000) + 5000,
          coverUrl: song.coverUrl || undefined,
          lyrics: song.lyrics || undefined,
          audioUrl: song.youtubeId ? `yt:${song.youtubeId}` : undefined,
        });
      }
      console.log(`[by-genre] Imported ${songs.length} songs from ${genre} playlist.`);
    } catch (e: any) {
      console.error(`[by-genre] Error: ${e.message}`);
    }
  });
});

router.get("/scrape/lyrics/:songId", async (req, res): Promise<void> => {
  const songId = parseInt(req.params.songId);
  if (isNaN(songId)) {
    res.status(400).json({ error: "Invalid songId" });
    return;
  }

  const song = await db.select().from(songsTable).where(eq(songsTable.id, songId)).limit(1);
  if (!song.length) {
    res.status(404).json({ error: "Song not found" });
    return;
  }

  if (song[0].lyrics) {
    res.json({ lyrics: song[0].lyrics, cached: true });
    return;
  }

  res.status(404).json({ error: "No lyrics available for this song. Import the artist to get lyrics." });
});

export default router;
