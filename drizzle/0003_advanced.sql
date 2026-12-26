CREATE TABLE "custom_domain" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"hostname" text NOT NULL,
	"verified" boolean DEFAULT false NOT NULL,
	"checked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "custom_domain_hostname_unique" UNIQUE("hostname")
);
--> statement-breakpoint
CREATE TABLE "loyalty_member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"phone" text NOT NULL,
	"name" text,
	"points" integer DEFAULT 0 NOT NULL,
	"visits" integer DEFAULT 0 NOT NULL,
	"spent" integer DEFAULT 0 NOT NULL,
	"last_visit" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "loyalty_txn" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"member_id" uuid NOT NULL,
	"tab_id" uuid,
	"points" integer NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "price_rule" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"pct_off" integer NOT NULL,
	"days" integer[] DEFAULT '{0,1,2,3,4,5,6}' NOT NULL,
	"from_time" text NOT NULL,
	"to_time" text NOT NULL,
	"category_ids" uuid[] DEFAULT '{}' NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "promo" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"code" text NOT NULL,
	"kind" text DEFAULT 'pct' NOT NULL,
	"value" integer NOT NULL,
	"min_spend" integer DEFAULT 0 NOT NULL,
	"max_uses" integer,
	"uses" integer DEFAULT 0 NOT NULL,
	"starts_on" date,
	"ends_on" date,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reservation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"party_size" integer NOT NULL,
	"at" timestamp with time zone NOT NULL,
	"note" text,
	"status" text DEFAULT 'requested' NOT NULL,
	"table_id" uuid,
	"guest_key" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "team_member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"email" text NOT NULL,
	"user_id" text,
	"role" text DEFAULT 'editor' NOT NULL,
	"invited_at" timestamp with time zone DEFAULT now() NOT NULL,
	"joined_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "batch" text;--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "domain_id" uuid;--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "rules" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "ab" jsonb;--> statement-breakpoint
ALTER TABLE "qr_code" ADD COLUMN "created_by" text;--> statement-breakpoint
ALTER TABLE "menu_item" ADD COLUMN "source_item_id" uuid;--> statement-breakpoint
ALTER TABLE "restaurant" ADD COLUMN "loyalty" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurant" ADD COLUMN "online" jsonb DEFAULT '{}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "restaurant" ADD COLUMN "menu_source_id" uuid;--> statement-breakpoint
ALTER TABLE "scan" ADD COLUMN "variant" text;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "loyalty_phone" text;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "reward_points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "points_earned" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "promo_id" uuid;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "delivery_address" text;--> statement-breakpoint
ALTER TABLE "tab" ADD COLUMN "pickup_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "workspace_name" text;--> statement-breakpoint
ALTER TABLE "custom_domain" ADD CONSTRAINT "custom_domain_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_member" ADD CONSTRAINT "loyalty_member_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_txn" ADD CONSTRAINT "loyalty_txn_member_id_loyalty_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."loyalty_member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "loyalty_txn" ADD CONSTRAINT "loyalty_txn_tab_id_tab_id_fk" FOREIGN KEY ("tab_id") REFERENCES "public"."tab"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "price_rule" ADD CONSTRAINT "price_rule_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promo" ADD CONSTRAINT "promo_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reservation" ADD CONSTRAINT "reservation_table_id_dining_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."dining_table"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member" ADD CONSTRAINT "team_member_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "team_member" ADD CONSTRAINT "team_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "domain_owner" ON "custom_domain" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_restaurant_phone" ON "loyalty_member" USING btree ("restaurant_id","phone");--> statement-breakpoint
CREATE INDEX "loyaltytxn_member" ON "loyalty_txn" USING btree ("member_id","created_at");--> statement-breakpoint
CREATE INDEX "pricerule_restaurant" ON "price_rule" USING btree ("restaurant_id");--> statement-breakpoint
CREATE UNIQUE INDEX "promo_restaurant_code" ON "promo" USING btree ("restaurant_id","code");--> statement-breakpoint
CREATE INDEX "reservation_restaurant_at" ON "reservation" USING btree ("restaurant_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "team_owner_email" ON "team_member" USING btree ("owner_id","email");--> statement-breakpoint
CREATE INDEX "team_user" ON "team_member" USING btree ("user_id");