import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, songsTable, artistsTable, albumsTable } from "@workspace/db";
import { importArtistData, searchArtist, scrapeLyrics } from "../lib/scraper";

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

    let artistId: number;
    const existing = await db.select().from(artistsTable).where(eq(artistsTable.name, data.artist.name)).limit(1);

    if (existing.length > 0) {
      artistId = existing[0].id;
      if (data.artist.imageUrl) {
        await db.update(artistsTable)
          .set({ imageUrl: data.artist.imageUrl })
          .where(eq(artistsTable.id, artistId));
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
    const existingAlbum = await db.select().from(albumsTable)
      .where(eq(albumsTable.artistId, artistId))
      .limit(1);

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

    for (let i = 0; i < data.songs.length; i++) {
      const song = data.songs[i];

      const existingSong = await db.select().from(songsTable)
        .where(eq(songsTable.title, song.title))
        .limit(1);

      if (existingSong.length > 0) {
        await db.update(songsTable)
          .set({
            ...(song.lyrics && { lyrics: song.lyrics }),
            ...(song.coverUrl && { coverUrl: song.coverUrl }),
            ...(song.youtubeId && { audioUrl: `yt:${song.youtubeId}` }),
          })
          .where(eq(songsTable.id, existingSong[0].id));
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
