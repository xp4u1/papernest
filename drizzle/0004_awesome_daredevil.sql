CREATE TYPE "public"."reading_status" AS ENUM('reading', 'completed', 'want_to_read');--> statement-breakpoint
CREATE TABLE "userLib" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "userLib_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"user_id" text NOT NULL,
	"book_id" integer NOT NULL,
	"status" "reading_status" DEFAULT 'want_to_read' NOT NULL,
	"added_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "library_entry_user_book_unique" UNIQUE("user_id","book_id")
);
--> statement-breakpoint
ALTER TABLE "userLib" ADD CONSTRAINT "userLib_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "userLib" ADD CONSTRAINT "userLib_book_id_book_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."book"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "library_entry_user_id_idx" ON "userLib" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "library_entry_book_id_idx" ON "userLib" USING btree ("book_id");