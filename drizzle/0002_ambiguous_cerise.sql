CREATE TABLE "author" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "author_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"openlibrary_key" text NOT NULL,
	"name" text NOT NULL,
	"aliases" text[] DEFAULT ARRAY[]::text[],
	"bio" text,
	"birth_date" text,
	"death_date" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "author_openlibrary_key_unique" UNIQUE("openlibrary_key")
);
--> statement-breakpoint
CREATE TABLE "book" (
	"id" integer PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "book_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 2147483647 START WITH 1 CACHE 1),
	"openlibrary_work_key" text NOT NULL,
	"openlibrary_edition_key" text NOT NULL,
	"isbn_10" text,
	"isbn_13" text,
	"title" text NOT NULL,
	"description" text,
	"series" text,
	"subjects" text[],
	"subject_people" text[],
	"subject_places" text[],
	"subject_times" text[],
	"cover" text,
	"published_date" text,
	"pages" integer,
	"physical_format" text,
	"language" text,
	"publishers" text[] DEFAULT ARRAY[]::text[],
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "book_openlibrary_edition_key_unique" UNIQUE("openlibrary_edition_key"),
	CONSTRAINT "book_isbn_10_unique" UNIQUE("isbn_10"),
	CONSTRAINT "book_isbn_13_unique" UNIQUE("isbn_13")
);
--> statement-breakpoint
CREATE TABLE "book_author" (
	"book_id" integer NOT NULL,
	"author_id" integer NOT NULL,
	CONSTRAINT "book_author_book_id_author_id_pk" PRIMARY KEY("book_id","author_id")
);
--> statement-breakpoint
ALTER TABLE "book_author" ADD CONSTRAINT "book_author_book_id_book_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."book"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "book_author" ADD CONSTRAINT "book_author_author_id_author_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."author"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "author_name_idx" ON "author" USING btree ("name");--> statement-breakpoint
CREATE INDEX "book_openlibrary_work_key_idx" ON "book" USING btree ("openlibrary_work_key");--> statement-breakpoint
CREATE INDEX "book_isbn10_idx" ON "book" USING btree ("isbn_10");--> statement-breakpoint
CREATE INDEX "book_isbn13_idx" ON "book" USING btree ("isbn_13");--> statement-breakpoint
CREATE INDEX "book_title_idx" ON "book" USING btree ("title");--> statement-breakpoint
CREATE INDEX "book_author_book_id_idx" ON "book_author" USING btree ("book_id");--> statement-breakpoint
CREATE INDEX "book_author_author_id_idx" ON "book_author" USING btree ("author_id");