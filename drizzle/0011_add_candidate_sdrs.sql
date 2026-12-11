ALTER TABLE "candidates" ADD CONSTRAINT "candidates_id_organization_id_unique" UNIQUE("id","organization_id");--> statement-breakpoint
CREATE TABLE "candidate_sdrs" (
	"candidate_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidate_sdrs_candidate_id_user_id_pk" PRIMARY KEY("candidate_id","user_id"),
	CONSTRAINT "candidate_sdrs_candidate_id_unique" UNIQUE("candidate_id")
);
--> statement-breakpoint
ALTER TABLE "candidate_sdrs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "candidate_sdrs" ADD CONSTRAINT "candidate_sdrs_candidate_fk" FOREIGN KEY ("candidate_id","organization_id") REFERENCES "public"."candidates"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "candidate_sdrs" ADD CONSTRAINT "candidate_sdrs_membership_fk" FOREIGN KEY ("user_id","organization_id") REFERENCES "public"."memberships"("user_id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_candidate_sdrs_user_id_organization_id" ON "candidate_sdrs" USING btree ("user_id","organization_id");