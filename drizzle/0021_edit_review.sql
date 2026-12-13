CREATE TYPE "public"."edit_kind" AS ENUM('create', 'update');--> statement-breakpoint
CREATE TYPE "public"."edit_status" AS ENUM('pending', 'approved', 'reverted');--> statement-breakpoint
ALTER TABLE "edit_log" ADD COLUMN "kind" "edit_kind" DEFAULT 'update' NOT NULL;--> statement-breakpoint
ALTER TABLE "edit_log" ADD COLUMN "status" "edit_status" DEFAULT 'pending' NOT NULL;--> statement-breakpoint
ALTER TABLE "edit_log" ADD COLUMN "reviewed_by_user_id" text;--> statement-breakpoint
ALTER TABLE "edit_log" ADD COLUMN "reviewed_at" timestamp;--> statement-breakpoint
ALTER TABLE "edit_log" ADD CONSTRAINT "edit_log_reviewed_by_user_id_user_id_fk" FOREIGN KEY ("reviewed_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
UPDATE "edit_log" SET "status" = 'approved';
