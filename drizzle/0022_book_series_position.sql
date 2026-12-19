ALTER TABLE "book" ADD COLUMN "series_position" double precision;--> statement-breakpoint
CREATE INDEX "book_series_idx" ON "book" USING btree ("series");
