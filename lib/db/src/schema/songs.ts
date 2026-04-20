import { pgTable, text, serial, timestamp, integer, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { artistsTable } from "./artists";
import { albumsTable } from "./albums";

export const songsTable = pgTable("songs", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  artistId: integer("artist_id").notNull().references(() => artistsTable.id),
  albumId: integer("album_id").references(() => albumsTable.id),
  duration: integer("duration").notNull().default(180),
  genre: text("genre").notNull().default("Pop"),
  playCount: integer("play_count").notNull().default(0),
  trackNumber: integer("track_number").default(1),
  audioUrl: text("audio_url"),
  coverUrl: text("cover_url"),
  lyrics: text("lyrics"),
  liked: boolean("liked").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertSongSchema = createInsertSchema(songsTable).omit({ id: true, createdAt: true });
export type InsertSong = z.infer<typeof insertSongSchema>;
export type Song = typeof songsTable.$inferSelect;
