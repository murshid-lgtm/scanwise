ALTER TYPE "public"."qr_type" ADD VALUE 'bio';--> statement-breakpoint
ALTER TYPE "public"."qr_type" ADD VALUE 'card';--> statement-breakpoint
ALTER TYPE "public"."qr_type" ADD VALUE 'pdf';--> statement-breakpoint
ALTER TYPE "public"."qr_type" ADD VALUE 'review';--> statement-breakpoint
CREATE TABLE "feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"tab_id" uuid,
	"rating" integer NOT NULL,
	"comment" text,
	"name" text,
	"phone" text,
	"to_google" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "page_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code_id" uuid NOT NULL,
	"rating" integer NOT NULL,
	"comment" text,
	"contact" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "wa_message" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"to" text NOT NULL,
	"kind" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "expired_url" text;--> statement-breakpoint
ALTER TABLE "order" ADD COLUMN "client_key" text;--> statement-breakpoint
ALTER TABLE "payment" ADD COLUMN "client_key" text;--> statement-breakpoint
ALTER TABLE "restaurant" ADD COLUMN "extras" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "delivery_app" text;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "external_ref" text;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "locale" text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "brand_kit" jsonb;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "tracking" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "feedback" ADD CONSTRAINT "feedback_tab_id_tab_id_fk" FOREIGN KEY ("tab_id") REFERENCES "public"."tab"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "page_feedback" ADD CONSTRAINT "page_feedback_code_id_qr_code_id_fk" FOREIGN KEY ("code_id") REFERENCES "public"."qr_code"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wa_message" ADD CONSTRAINT "wa_message_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "feedback_restaurant_at" ON "feedback" USING btree ("restaurant_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_tab" ON "feedback" USING btree ("tab_id");--> statement-breakpoint
CREATE INDEX "pagefeedback_code" ON "page_feedback" USING btree ("code_id","created_at");--> statement-breakpoint
CREATE INDEX "wamsg_restaurant_at" ON "wa_message" USING btree ("restaurant_id","created_at");--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_client_key_unique" UNIQUE("client_key");--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_client_key_unique" UNIQUE("client_key");