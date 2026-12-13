CREATE TABLE "share_page_profiles" (
	"share_page_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"added_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "share_page_profiles_share_page_id_profile_id_pk" PRIMARY KEY("share_page_id","profile_id")
);
--> statement-breakpoint
ALTER TABLE "share_page_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "share_pages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"show_candidate_names" boolean DEFAULT false NOT NULL,
	"access" text DEFAULT 'open' NOT NULL,
	"passcode" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "share_pages_id_organization_id_unique" UNIQUE("id","organization_id"),
	CONSTRAINT "share_pages_organization_id_slug_unique" UNIQUE("organization_id","slug"),
	CONSTRAINT "share_pages_access_check" CHECK ("share_pages"."access" = ANY (ARRAY['open', 'passcode'])),
	CONSTRAINT "share_pages_passcode_check" CHECK ("share_pages"."access" <> 'passcode' OR "share_pages"."passcode" IS NOT NULL),
	CONSTRAINT "share_pages_slug_check" CHECK ("share_pages"."slug" ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length("share_pages"."slug") BETWEEN 3 AND 60)
);
--> statement-breakpoint
ALTER TABLE "share_pages" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "requests" ADD COLUMN "share_page_id" uuid;--> statement-breakpoint
ALTER TABLE "share_page_profiles" ADD CONSTRAINT "share_page_profiles_share_page_fk" FOREIGN KEY ("share_page_id","organization_id") REFERENCES "public"."share_pages"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_page_profiles" ADD CONSTRAINT "share_page_profiles_profile_fk" FOREIGN KEY ("profile_id","organization_id") REFERENCES "public"."profiles"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_pages" ADD CONSTRAINT "share_pages_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_pages" ADD CONSTRAINT "share_pages_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_share_page_profiles_profile_id_organization_id" ON "share_page_profiles" USING btree ("profile_id","organization_id");--> statement-breakpoint
CREATE INDEX "idx_share_pages_organization_id_updated_at" ON "share_pages" USING btree ("organization_id","updated_at");--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_share_page_id_share_pages_id_fk" FOREIGN KEY ("share_page_id") REFERENCES "public"."share_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE TRIGGER "share_pages_updated_at" BEFORE UPDATE ON "share_pages" FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');
