ALTER TABLE "review" ADD COLUMN "user_id" text;--> statement-breakpoint
ALTER TABLE "review" ADD COLUMN "book_id" integer;--> statement-breakpoint
UPDATE "review" SET "user_id" = "post"."user_id", "book_id" = "post"."book_id" FROM "post" WHERE "post"."id" = "review"."post_id";--> statement-breakpoint
ALTER TABLE "review" ALTER COLUMN "user_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "review" ALTER COLUMN "book_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_book_id_book_id_fk" FOREIGN KEY ("book_id") REFERENCES "public"."book"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review" ADD CONSTRAINT "review_user_book_unique" UNIQUE("user_id","book_id");
