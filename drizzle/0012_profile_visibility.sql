CREATE TYPE "public"."profile_visibility" AS ENUM('public', 'friends');--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "profile_visibility" "profile_visibility" DEFAULT 'public' NOT NULL;