ALTER TABLE "book_edit" RENAME TO "edit_log";--> statement-breakpoint
ALTER INDEX "book_edit_book_id_idx" RENAME TO "edit_log_book_id_idx";--> statement-breakpoint
ALTER TABLE "edit_log" ALTER COLUMN "book_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "edit_log" ADD COLUMN "author_id" integer;--> statement-breakpoint
ALTER TABLE "edit_log" ADD CONSTRAINT "edit_log_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "edit_log_author_id_idx" ON "edit_log" USING btree ("author_id");--> statement-breakpoint
ALTER TABLE "edit_log" ADD CONSTRAINT "edit_log_target_check" CHECK (("book_id" IS NULL) <> ("author_id" IS NULL));
