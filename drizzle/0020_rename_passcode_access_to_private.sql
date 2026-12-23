ALTER TABLE "share_pages" DROP CONSTRAINT "share_pages_access_check";--> statement-breakpoint
ALTER TABLE "share_pages" DROP CONSTRAINT "share_pages_passcode_check";--> statement-breakpoint
UPDATE "share_pages" SET "access" = 'private' WHERE "access" = 'passcode';--> statement-breakpoint
ALTER TABLE "share_pages" ADD CONSTRAINT "share_pages_access_check" CHECK ("share_pages"."access" = ANY (ARRAY['open', 'private']));--> statement-breakpoint
ALTER TABLE "share_pages" ADD CONSTRAINT "share_pages_passcode_check" CHECK ("share_pages"."access" <> 'private' OR "share_pages"."passcode" IS NOT NULL);