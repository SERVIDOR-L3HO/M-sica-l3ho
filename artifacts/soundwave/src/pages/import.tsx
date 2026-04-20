import React, { useState } from "react";
import { Search, Download, CheckCircle, AlertCircle, Loader2, Music } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { motion } from "framer-motion";
import { toast } from "sonner";

const API_BASE = import.meta.env.BASE_URL.replace(/\/$/, "") + "/api";

interface ImportResult {
  artist: string;
  imported: number;
  updated: number;
  importedSongs: string[];
  skippedSongs: string[];
  errors: string[];
}

interface ArtistPreview {
  name: string;
  imageUrl: string | null;
  musicaId: number;
}

export default function ImportPage() {
  const [query, setQuery] = useState("");
  const [maxSongs, setMaxSongs] = useState(10);
  const [genre, setGenre] = useState("Pop");
  const [isSearching, setIsSearching] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [preview, setPreview] = useState<ArtistPreview | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setIsSearching(true);
    setPreview(null);
    setResult(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/scrape/search-artist`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: query.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Artist not found");
      setPreview(data);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsSearching(false);
    }
  };

  const handleImport = async () => {
    if (!preview) return;
    setIsImporting(true);
    setResult(null);
    setError(null);

    try {
      const res = await fetch(`${API_BASE}/scrape/import`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artistName: preview.name,
          maxSongs,
          genre,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Import failed");
      setResult(data);
      toast.success(`Imported ${data.imported} songs from ${data.artist}`);
    } catch (err: any) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setIsImporting(false);
    }
  };

  const genres = ["Pop", "Rock", "Electronic", "Hip-Hop", "Reggaeton", "Latin", "Jazz", "Folk", "Classical", "R&B"];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="p-4 md:p-8 pb-28 max-w-2xl mx-auto space-y-8"
    >
      <div className="border-b border-border/50 pb-6">
        <h1 className="text-3xl md:text-4xl font-black tracking-tight text-foreground">
          Importar desde Musica.com
        </h1>
        <p className="text-muted-foreground mt-2">
          Busca un artista y descarga sus canciones y letras directamente desde musica.com
        </p>
      </div>

      <form onSubmit={handleSearch} className="space-y-4">
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Nombre del artista (ej: Shakira, Bad Bunny...)"
              className="pl-9 bg-card border-border"
            />
          </div>
          <Button type="submit" disabled={isSearching || !query.trim()}>
            {isSearching ? <Loader2 className="w-4 h-4 animate-spin" /> : "Buscar"}
          </Button>
        </div>
      </form>

      {error && (
        <div className="flex items-center gap-3 p-4 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive">
          <AlertCircle className="w-5 h-5 shrink-0" />
          <p className="text-sm">{error}</p>
        </div>
      )}

      {preview && !result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-xl p-6 space-y-6"
        >
          <div className="flex items-center gap-4">
            {preview.imageUrl ? (
              <img
                src={preview.imageUrl}
                alt={preview.name}
                className="w-20 h-20 rounded-xl object-cover shadow-md"
              />
            ) : (
              <div className="w-20 h-20 rounded-xl bg-muted flex items-center justify-center">
                <Music className="w-8 h-8 text-muted-foreground" />
              </div>
            )}
            <div>
              <h2 className="text-2xl font-bold text-foreground">{preview.name}</h2>
              <p className="text-sm text-muted-foreground">Encontrado en musica.com</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Canciones a importar
              </label>
              <Input
                type="number"
                min={1}
                max={30}
                value={maxSongs}
                onChange={(e) => setMaxSongs(parseInt(e.target.value) || 10)}
                className="bg-background border-border"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Género
              </label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full h-10 rounded-md border border-border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {genres.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
          </div>

          <Button
            onClick={handleImport}
            disabled={isImporting}
            className="w-full gap-2"
          >
            {isImporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Importando canciones y letras...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Importar {maxSongs} canciones de {preview.name}
              </>
            )}
          </Button>

          {isImporting && (
            <p className="text-xs text-center text-muted-foreground">
              Esto puede tardar unos segundos mientras se descarga cada canción...
            </p>
          )}
        </motion.div>
      )}

      {result && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <div className="flex items-center gap-3 p-4 rounded-lg bg-green-500/10 border border-green-500/20 text-green-400">
            <CheckCircle className="w-5 h-5 shrink-0" />
            <div>
              <p className="font-semibold">{result.imported} canciones importadas de {result.artist}</p>
              {result.updated > 0 && (
                <p className="text-sm opacity-80">{result.updated} canciones actualizadas (ya existían)</p>
              )}
            </div>
          </div>

          {result.importedSongs.length > 0 && (
            <div className="bg-card border border-border rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                Canciones importadas
              </h3>
              <ul className="space-y-1">
                {result.importedSongs.map((song) => (
                  <li key={song} className="flex items-center gap-2 text-sm text-foreground">
                    <CheckCircle className="w-3.5 h-3.5 text-green-400 shrink-0" />
                    {song}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {result.errors.length > 0 && (
            <div className="bg-card border border-destructive/20 rounded-xl p-4 space-y-3">
              <h3 className="text-sm font-semibold text-destructive/80 uppercase tracking-wider">
                Errores
              </h3>
              <ul className="space-y-1">
                {result.errors.map((err, i) => (
                  <li key={i} className="text-xs text-muted-foreground">{err}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              variant="outline"
              onClick={() => { setResult(null); setPreview(null); setQuery(""); }}
              className="flex-1"
            >
              Importar otro artista
            </Button>
            <Button
              onClick={() => { setResult(null); }}
              className="flex-1"
            >
              Importar más canciones
            </Button>
          </div>
        </motion.div>
      )}

      <div className="bg-card/50 border border-border/50 rounded-xl p-4 space-y-2">
        <h3 className="text-sm font-semibold text-muted-foreground">Cómo funciona</h3>
        <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
          <li>Busca el artista por nombre en musica.com</li>
          <li>Se importan sus canciones más populares con portadas y letras</li>
          <li>Las canciones aparecen en la sección de Artistas y Álbumes</li>
          <li>Las letras se guardan y se pueden ver desde cada canción</li>
        </ul>
      </div>
    </motion.div>
  );
}
