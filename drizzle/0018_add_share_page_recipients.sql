CREATE TABLE "share_page_recipients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"share_page_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"token" text NOT NULL,
	"first_opened_at" timestamp with time zone,
	"last_opened_at" timestamp with time zone,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "share_page_recipients_id_organization_id_unique" UNIQUE("id","organization_id"),
	CONSTRAINT "share_page_recipients_share_page_id_email_unique" UNIQUE("share_page_id","email"),
	CONSTRAINT "share_page_recipients_token_unique" UNIQUE("token"),
	CONSTRAINT "share_page_recipients_email_check" CHECK ("share_page_recipients"."email" = lower("share_page_recipients"."email"))
);
--> statement-breakpoint
ALTER TABLE "share_page_recipients" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "requests" ADD COLUMN "recipient_id" uuid;--> statement-breakpoint
ALTER TABLE "share_page_recipients" ADD CONSTRAINT "share_page_recipients_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "share_page_recipients" ADD CONSTRAINT "share_page_recipients_share_page_fk" FOREIGN KEY ("share_page_id","organization_id") REFERENCES "public"."share_pages"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_recipient_id_share_page_recipients_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."share_page_recipients"("id") ON DELETE set null ON UPDATE no action;