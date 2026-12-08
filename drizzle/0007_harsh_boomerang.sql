CREATE TABLE "memberships" (
	"user_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "memberships_user_id_organization_id_pk" PRIMARY KEY("user_id","organization_id"),
	CONSTRAINT "memberships_role_check" CHECK ("memberships"."role" = ANY (ARRAY['super_admin', 'sdr']))
);
--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "pay_percentage" integer;--> statement-breakpoint
ALTER TABLE "candidates" ADD COLUMN "work_authorization" text;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "memberships" ADD CONSTRAINT "memberships_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_memberships_user_id" ON "memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_memberships_org_id" ON "memberships" USING btree ("organization_id");--> statement-breakpoint
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_pay_percentage_check" CHECK ("candidates"."pay_percentage" BETWEEN 1 AND 100);--> statement-breakpoint
ALTER TABLE "candidates" ADD CONSTRAINT "candidates_pay_basis_check" CHECK ("candidates"."pay_percentage" IS NULL OR ("candidates"."pay_rate_min" IS NULL AND "candidates"."pay_rate_max" IS NULL));