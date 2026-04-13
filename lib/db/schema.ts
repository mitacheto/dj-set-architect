import {
  pgTable,
  uuid,
  text,
  integer,
  real,
  timestamp,
  index,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

export const tracks = pgTable(
  'tracks',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    userId: uuid('user_id').notNull(),
    title: text('title').notNull(),
    artist: text('artist'),
    album: text('album'),
    durationMs: integer('duration_ms'),
    bpm: real('bpm'),
    bpmHalf: real('bpm_half'),
    bpmDouble: real('bpm_double'),
    keyCamelot: text('key_camelot'),
    keyStandard: text('key_standard'),
    analysisConfidence: real('analysis_confidence'),
    analysisStatus: text('analysis_status').notNull().default('pending'),
    filePath: text('file_path').notNull(),
    fileHash: text('file_hash'),
    fileSizeBytes: integer('file_size_bytes'),
    mimeType: text('mime_type'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  (table) => [
    index('tracks_user_id_idx').on(table.userId),
    index('tracks_user_id_key_camelot_idx').on(table.userId, table.keyCamelot),
    index('tracks_user_id_bpm_idx').on(table.userId, table.bpm),
    // Partial unique constraint added via raw SQL in migration
  ],
);

export type Track = typeof tracks.$inferSelect;
export type NewTrack = typeof tracks.$inferInsert;
