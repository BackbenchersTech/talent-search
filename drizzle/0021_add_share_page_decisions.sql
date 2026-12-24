ALTER TABLE "share_page_recipients" ADD CONSTRAINT "share_page_recipients_id_share_page_id_organization_id_unique" UNIQUE("id","share_page_id","organization_id");--> statement-breakpoint
CREATE TABLE "share_page_decisions" (
	"recipient_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"share_page_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"decision" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "share_page_decisions_recipient_id_profile_id_pk" PRIMARY KEY("recipient_id","profile_id"),
	CONSTRAINT "share_page_decisions_decision_check" CHECK ("share_page_decisions"."decision" = ANY (ARRAY['shortlist', 'pass']))
);--> statement-breakpoint
ALTER TABLE "share_page_decisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "share_page_decisions" ADD CONSTRAINT "share_page_decisions_recipient_fk" FOREIGN KEY ("recipient_id","share_page_id","organization_id") REFERENCES "public"."share_page_recipients"("id","share_page_id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_page_decisions" ADD CONSTRAINT "share_page_decisions_page_profile_fk" FOREIGN KEY ("share_page_id","profile_id") REFERENCES "public"."share_page_profiles"("share_page_id","profile_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_share_page_decisions_share_page_id_profile_id" ON "share_page_decisions" USING btree ("share_page_id","profile_id");--> statement-breakpoint
CREATE TRIGGER "share_page_decisions_updated_at" BEFORE UPDATE ON "share_page_decisions" FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');