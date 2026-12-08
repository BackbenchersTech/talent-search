CREATE EXTENSION IF NOT EXISTS moddatetime;--> statement-breakpoint
CREATE TRIGGER "candidates_updated_at" BEFORE UPDATE ON "candidates" FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');--> statement-breakpoint
CREATE TRIGGER "profiles_updated_at" BEFORE UPDATE ON "profiles" FOR EACH ROW EXECUTE FUNCTION moddatetime('updated_at');
