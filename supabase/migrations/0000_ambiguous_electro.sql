CREATE TABLE "tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"artist" text,
	"album" text,
	"duration_ms" integer,
	"bpm" real,
	"bpm_half" real,
	"bpm_double" real,
	"key_camelot" text,
	"key_standard" text,
	"analysis_confidence" real,
	"analysis_status" text DEFAULT 'pending' NOT NULL,
	"file_path" text NOT NULL,
	"file_hash" text,
	"file_size_bytes" integer,
	"mime_type" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "tracks_user_id_idx" ON "tracks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "tracks_user_id_key_camelot_idx" ON "tracks" USING btree ("user_id","key_camelot");--> statement-breakpoint
CREATE INDEX "tracks_user_id_bpm_idx" ON "tracks" USING btree ("user_id","bpm");