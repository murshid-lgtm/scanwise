ALTER TABLE "user" ADD COLUMN "menu_plan" text DEFAULT 'free' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "menu_plan_interval" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "menu_plan_period_end" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "menu_cancel_at_period_end" boolean DEFAULT false NOT NULL;