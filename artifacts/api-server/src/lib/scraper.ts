import * as cheerio from "cheerio";

const BASE_URL = "https://www.musica.com";
const SOUNDFLY_BASE = "https://soundfly.es";
const USER_AGENT = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

async function fetchHtml(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      "Accept-Language": "es-ES,es;q=0.9,en;q=0.8",
      "Cache-Control": "no-cache",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return res.text();
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface ScrapedSong {
  title: string;
  artistName: string;
  coverUrl: string | null;
  lyrics: string | null;
  musicaId: number;
  youtubeId: string | null;
}

export interface ScrapedArtist {
  name: string;
  imageUrl: string | null;
  musicaId: number;
  genre?: string;
}

export async function searchArtist(query: string): Promise<ScrapedArtist | null> {
  const url = `${BASE_URL}/letras.asp?t2=${encodeURIComponent(query)}`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const artistRow = $("table tr").filter((_, el) => {
    const href = $(el).find("a").attr("href") || "";
    return href.includes("letras.asp?letras=") && !href.includes("letra=");
  }).first();

  if (!artistRow.length) return null;

  const link = artistRow.find("a[href*='letras.asp?letras=']").first();
  const href = link.attr("href") || "";
  const idMatch = href.match(/letras=(\d+)/);
  if (!idMatch) return null;

  const musicaId = parseInt(idMatch[1]);

  let name = "";
  artistRow.find("a[href*='letras.asp?letras=']").each((_, el) => {
    const text = $(el).text().trim();
    if (text && text.length > 0) {
      name = text;
      return false;
    }
  });

  if (!name) {
    name = artistRow.find("font b").first().text().trim();
  }

  const img = artistRow.find("img").first().attr("src") || null;

  return { name, imageUrl: img, musicaId };
}

export async function getArtistSongs(musicaId: number, limit = 20): Promise<Array<{ title: string; musicaId: number }>> {
  const url = `${BASE_URL}/letras.asp?letras=${musicaId}`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const songs: Array<{ title: string; musicaId: number }> = [];

  $("ul.listado-letras li a").each((_, el) => {
    const href = $(el).attr("href") || "";
    const idMatch = href.match(/letra=(\d+)/);
    if (!idMatch) return;
    const title = $(el).text().trim();
    if (!title || title.startsWith("Letra ")) {
      const cleanTitle = title.replace(/^Letra\s+/, "");
      if (cleanTitle) songs.push({ title: cleanTitle, musicaId: parseInt(idMatch[1]) });
    } else {
      songs.push({ title, musicaId: parseInt(idMatch[1]) });
    }
    return songs.length < limit ? undefined : false;
  });

  return songs.slice(0, limit);
}

export async function scrapeYouTubeId(videoblogsUrl: string): Promise<string | null> {
  try {
    const html = await fetchHtml(videoblogsUrl);
    const match = html.match(/videoId:\s*'([^']{6,15})'/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
}

export async function scrapeLyrics(musicaId: number): Promise<ScrapedSong | null> {
  const url = `${BASE_URL}/letras.asp?letra=${musicaId}`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  // --- JSON-LD structured data (more reliable than HTML parsing) ---
  let ldJson: any = {};
  try {
    const ldScript = $('script[type="application/ld+json"]').first().html() || "";
    if (ldScript) ldJson = JSON.parse(ldScript);
  } catch {}

  const title = ldJson.name || $(".letra .info h1").first().text().trim();
  const artistName = ldJson.byArtist?.name || $(".letra .info a").first().text().trim();
  // High-res artist image from JSON-LD, fallback to og:image or default cover
  const ogImage = $("meta[property='og:image']").attr("content") || null;
  const coverUrl = ldJson.image?.url || ogImage || `https://i.musicaimg.com/letras/500/${musicaId}.jpg`;

  if (!title || !artistName) return null;

  // --- Lyrics ---
  const lyricsEl = $("#letra");
  lyricsEl.find("script, .tfp, .vincontent, style").remove();
  lyricsEl.find("#widgetLoaded").remove();
  lyricsEl.find("h2").remove();
  lyricsEl.find("div").remove();

  const paragraphs: string[] = [];
  lyricsEl.find("p").each((_, el) => {
    const text = $(el).html()
      ?.replace(/<br\s*\/?>/gi, "\n")
      ?.replace(/<[^>]+>/g, "")
      ?.trim();
    if (text && text.length > 0 && !text.startsWith("<script")) {
      paragraphs.push(text);
    }
  });

  const lyrics = paragraphs.length > 0 ? paragraphs.join("\n\n") : null;

  // --- YouTube ID from videoblogs.com ---
  const videoblogsLink = $("a[href*='videoblogs.com']").first().attr("href") || null;
  let youtubeId: string | null = null;
  if (videoblogsLink) {
    await delay(200);
    youtubeId = await scrapeYouTubeId(videoblogsLink);
  }

  return { title, artistName, coverUrl, lyrics, musicaId, youtubeId };
}

export async function getArtistInfo(musicaId: number): Promise<{ name: string; imageUrl: string | null; bio: string | null }> {
  const url = `${BASE_URL}/letras.asp?letras=${musicaId}`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  // Try JSON-LD first for artist image
  let ldJson: any = {};
  try {
    const ldScript = $('script[type="application/ld+json"]').first().html() || "";
    if (ldScript) ldJson = JSON.parse(ldScript);
  } catch {}

  const nameEl = $(".perfil h1").first().text().replace(/^Letras de\s+/i, "").trim();
  const imageEl = $(".perfil .poster img").first();
  let imageUrl = imageEl.attr("src") || null;

  if (!imageUrl || imageUrl.includes("transp.gif")) {
    imageUrl = imageEl.attr("data-src") || null;
  }

  // JSON-LD may have a higher-res image
  if (ldJson.image?.url && !ldJson.image.url.includes("transp.gif")) {
    imageUrl = ldJson.image.url;
  }

  const bioEl = $(".zonabio p").first().text().trim();
  const bio = bioEl || null;

  return { name: nameEl, imageUrl, bio };
}

// Get top artist IDs from musica.com rankings
export async function getTopArtistIds(limit = 20): Promise<number[]> {
  const url = `${BASE_URL}/letras.asp?topmusica=musica`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const ids: number[] = [];
  const seen = new Set<number>();

  $("a[href*='letras.asp?letras=']").each((_, el) => {
    const href = $(el).attr("href") || "";
    const match = href.match(/letras=(\d+)/);
    if (match) {
      const id = parseInt(match[1]);
      if (!seen.has(id)) {
        seen.add(id);
        ids.push(id);
      }
    }
    return ids.length < limit ? undefined : false;
  });

  return ids;
}

// Get song IDs from a genre playlist (novedades)
export async function getSongIdsFromPlaylist(
  genre: string,
  limit = 20
): Promise<Array<{ musicaId: number; title?: string; artist?: string; coverUrl?: string }>> {
  const slugMap: Record<string, string> = {
    reggaeton: "reggaeton",
    pop: "pop",
    rock: "rock",
    latina: "musica-latina",
    "hip-hop": "hip-hop",
    trap: "trap",
    indie: "musica-indie",
    electronica: "musica-electronica",
  };
  const slug = slugMap[genre.toLowerCase()] || genre.toLowerCase();
  const url = `${BASE_URL}/letras.asp?playlist=novedades-${slug}`;
  const html = await fetchHtml(url);
  const $ = cheerio.load(html);

  const songs: Array<{ musicaId: number; title?: string; artist?: string; coverUrl?: string }> = [];
  const seen = new Set<number>();

  $("ul.listado-letras li a[href*='letra=']").each((_, el) => {
    const href = $(el).attr("href") || "";
    const match = href.match(/letra=(\d+)/);
    if (!match) return;
    const id = parseInt(match[1]);
    if (seen.has(id)) return;
    seen.add(id);

    const titleEl = $(el).find(".info-letra p").first();
    const artistEl = $(el).find(".info-letra .interprete");
    const imgEl = $(el).find("img");
    const title = titleEl.text().trim() || undefined;
    const artist = artistEl.text().trim() || undefined;
    const img = imgEl.attr("src") || imgEl.attr("data-src") || undefined;

    songs.push({ musicaId: id, title, artist, coverUrl: img });
    return songs.length < limit ? undefined : false;
  });

  return songs;
}

export interface ImportArtistResult {
  artist: { name: string; imageUrl: string | null; musicaId: number };
  songs: ScrapedSong[];
  errors: string[];
}

export async function importArtistData(artistName: string, maxSongs = 15): Promise<ImportArtistResult> {
  const errors: string[] = [];

  const artistResult = await searchArtist(artistName);
  if (!artistResult) {
    throw new Error(`Artist "${artistName}" not found on musica.com`);
  }

  const artistInfo = await getArtistInfo(artistResult.musicaId).catch(() => ({
    name: artistResult.name,
    imageUrl: artistResult.imageUrl,
    bio: null,
  }));

  const songList = await getArtistSongs(artistResult.musicaId, maxSongs);

  const songs: ScrapedSong[] = [];
  for (const s of songList) {
    await delay(300);
    const song = await scrapeLyrics(s.musicaId).catch((err) => {
      errors.push(`Failed to scrape song ${s.title}: ${err.message}`);
      return null;
    });
    if (song) songs.push(song);
  }

  return {
    artist: {
      name: artistInfo.name || artistResult.name,
      imageUrl: artistInfo.imageUrl || artistResult.imageUrl,
      musicaId: artistResult.musicaId,
    },
    songs,
    errors,
  };
}

// ─── Soundfly.es integration ─────────────────────────────────────────────────

export interface SoundflyTrack {
  soundflyId: number;
  title: string;
  artistName: string;
  albumName: string | null;
  coverUrl: string | null;     // Spotify CDN image
  artistImageUrl: string | null;
  durationMs: number;
  spotifyPopularity: number;
  youtubeId: string | null;    // Usually null, fetched separately
}

function toSoundflySlug(query: string): string {
  return query.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
}

function parseSoundflyBootstrap(html: string): any | null {
  const match = html.match(/bootstrapData\s*=\s*(\{[\s\S]+?\})\s*;?\s*<\/script>/);
  if (!match) return null;
  try { return JSON.parse(match[1]); } catch { return null; }
}

export async function searchSoundfly(query: string, limit = 15): Promise<SoundflyTrack[]> {
  const slug = toSoundflySlug(query);
  const url = `${SOUNDFLY_BASE}/search/${encodeURIComponent(slug)}`;
  let html: string;
  try { html = await fetchHtml(url); } catch { return []; }

  const data = parseSoundflyBootstrap(html);
  if (!data) return [];

  const tracks: any[] = data.loaders?.searchPage?.results?.tracks?.data || [];
  return tracks.slice(0, limit).map((t: any) => ({
    soundflyId: t.id,
    title: t.name,
    artistName: t.artists?.[0]?.name ?? "Artista Desconocido",
    albumName: t.album?.name ?? null,
    coverUrl: t.album?.image ?? null,
    artistImageUrl: t.artists?.[0]?.image_small ?? null,
    durationMs: t.duration ?? 0,
    spotifyPopularity: t.spotify_popularity ?? 0,
    youtubeId: t.youtube_id ?? null,
  }));
}

export async function getSoundflyArtistTracks(artistName: string, limit = 15): Promise<SoundflyTrack[]> {
  const slug = toSoundflySlug(artistName);
  const url = `${SOUNDFLY_BASE}/artist/${encodeURIComponent(slug)}`;
  let html: string;
  try { html = await fetchHtml(url); } catch { return []; }

  const data = parseSoundflyBootstrap(html);
  if (!data) return [];

  const artistPage = data.loaders?.artistPage ?? data.loaders?.artist;
  const tracks: any[] = artistPage?.tracks?.data || artistPage?.topTracks || [];

  if (!tracks.length) return searchSoundfly(artistName, limit);

  return tracks.slice(0, limit).map((t: any) => ({
    soundflyId: t.id,
    title: t.name,
    artistName: t.artists?.[0]?.name ?? artistName,
    albumName: t.album?.name ?? null,
    coverUrl: t.album?.image ?? t.image ?? null,
    artistImageUrl: t.artists?.[0]?.image_small ?? null,
    durationMs: t.duration ?? 0,
    spotifyPopularity: t.spotify_popularity ?? 0,
    youtubeId: t.youtube_id ?? null,
  }));
}

// Search YouTube results page (no API key needed)
export async function getYouTubeIdForSong(artist: string, title: string): Promise<string | null> {
  const q = `${artist} ${title} official audio`.replace(/\s+/g, "+");
  const url = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
  try {
    const html = await fetchHtml(url);
    const matches = html.match(/"videoId":"([a-zA-Z0-9_-]{11})"/g);
    if (!matches?.length) return null;
    // Return first unique video ID
    return matches[0].replace(/"videoId":"/, "").replace(/"$/, "");
  } catch {
    return null;
  }
}

// ─── Genre playlist import ────────────────────────────────────────────────────

// Import songs directly from a genre playlist (no artist search needed)
export async function importFromPlaylist(
  genre: string,
  maxSongs = 15
): Promise<{ songs: ScrapedSong[]; errors: string[] }> {
  const errors: string[] = [];
  const songIds = await getSongIdsFromPlaylist(genre, maxSongs);
  const songs: ScrapedSong[] = [];

  for (const s of songIds) {
    await delay(300);
    const song = await scrapeLyrics(s.musicaId).catch((err) => {
      errors.push(`Failed to scrape ${s.musicaId}: ${err.message}`);
      return null;
    });
    if (song) songs.push(song);
  }

  return { songs, errors };
}
