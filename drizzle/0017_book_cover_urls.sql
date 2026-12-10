ALTER TABLE "book" ADD COLUMN "cover_small_url" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "cover_medium_url" text;--> statement-breakpoint
ALTER TABLE "book" ADD COLUMN "cover_large_url" text;--> statement-breakpoint
UPDATE "book" SET
	"cover_small_url" = 'https://covers.openlibrary.org/b/id/' || "cover" || '-S.jpg',
	"cover_medium_url" = 'https://covers.openlibrary.org/b/id/' || "cover" || '-M.jpg',
	"cover_large_url" = 'https://covers.openlibrary.org/b/id/' || "cover" || '-L.jpg'
WHERE "cover" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "book" DROP COLUMN "cover";--> statement-breakpoint
ALTER TABLE "book" ALTER COLUMN "openlibrary_work_key" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "book" ALTER COLUMN "openlibrary_edition_key" DROP NOT NULL;
--> statement-breakpoint
UPDATE "activity_event" SET "payload" = jsonb_set("payload", '{bookCover}', to_jsonb('https://covers.openlibrary.org/b/id/' || ("payload"->>'bookCover') || '-M.jpg')) WHERE ("payload"->>'bookCover') ~ '^[0-9]+$';
