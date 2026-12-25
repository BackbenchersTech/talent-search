ALTER TABLE "request_profiles" DROP CONSTRAINT "request_profiles_profile_fk";--> statement-breakpoint
ALTER TABLE "request_profiles" DROP CONSTRAINT "request_profiles_request_id_profile_id_pk";--> statement-breakpoint
ALTER TABLE "request_profiles" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "request_profiles" ALTER COLUMN "profile_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "request_profiles" ADD COLUMN "title" text;--> statement-breakpoint
ALTER TABLE "requests" ADD COLUMN "type" text;--> statement-breakpoint
ALTER TABLE "request_profiles" ADD CONSTRAINT "request_profiles_profile_fk" FOREIGN KEY ("profile_id","organization_id") REFERENCES "public"."profiles"("id","organization_id") ON DELETE set null ("profile_id");--> statement-breakpoint
ALTER TABLE "request_profiles" ADD CONSTRAINT "request_profiles_request_id_profile_id_unique" UNIQUE("request_id","profile_id");--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_type_check" CHECK ("requests"."type" = ANY (ARRAY['interview_request', 'contact_us', 'review']));--> statement-breakpoint
UPDATE "request_profiles" SET "title" = "profiles"."title" FROM "profiles" WHERE "profiles"."id" = "request_profiles"."profile_id" AND "request_profiles"."title" IS NULL;--> statement-breakpoint
UPDATE "requests" SET "type" = CASE WHEN "review_outcome" IS NOT NULL THEN 'review' WHEN EXISTS (SELECT 1 FROM "request_profiles" WHERE "request_profiles"."request_id" = "requests"."id") THEN 'interview_request' ELSE 'contact_us' END WHERE "type" IS NULL;--> statement-breakpoint
ALTER TABLE "request_profiles" ALTER COLUMN "title" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "requests" ALTER COLUMN "type" SET NOT NULL;