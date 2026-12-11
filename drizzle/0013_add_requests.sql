ALTER TABLE "profiles" ADD CONSTRAINT "profiles_id_organization_id_unique" UNIQUE("id","organization_id");--> statement-breakpoint
CREATE TABLE "request_profiles" (
	"request_id" uuid NOT NULL,
	"profile_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	CONSTRAINT "request_profiles_request_id_profile_id_pk" PRIMARY KEY("request_id","profile_id")
);--> statement-breakpoint
ALTER TABLE "request_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"company" text,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "requests_id_organization_id_unique" UNIQUE("id","organization_id")
);--> statement-breakpoint
ALTER TABLE "requests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "request_profiles" ADD CONSTRAINT "request_profiles_request_fk" FOREIGN KEY ("request_id","organization_id") REFERENCES "public"."requests"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "request_profiles" ADD CONSTRAINT "request_profiles_profile_fk" FOREIGN KEY ("profile_id","organization_id") REFERENCES "public"."profiles"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "requests" ADD CONSTRAINT "requests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_request_profiles_profile_id_organization_id" ON "request_profiles" USING btree ("profile_id","organization_id");--> statement-breakpoint
CREATE INDEX "idx_requests_organization_id_created_at" ON "requests" USING btree ("organization_id","created_at");