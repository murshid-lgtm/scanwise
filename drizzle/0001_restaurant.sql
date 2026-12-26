CREATE TYPE "public"."order_status" AS ENUM('new', 'preparing', 'ready', 'served', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."pay_method" AS ENUM('cash', 'card', 'online', 'other');--> statement-breakpoint
CREATE TYPE "public"."pay_status" AS ENUM('pending', 'succeeded', 'failed', 'refunded');--> statement-breakpoint
CREATE TYPE "public"."staff_role" AS ENUM('manager', 'cashier', 'waiter', 'kitchen');--> statement-breakpoint
CREATE TYPE "public"."stock_reason" AS ENUM('purchase', 'sale', 'void', 'waste', 'count', 'adjust');--> statement-breakpoint
CREATE TYPE "public"."tab_kind" AS ENUM('dine_in', 'takeaway', 'delivery');--> statement-breakpoint
CREATE TYPE "public"."tab_status" AS ENUM('open', 'closed', 'void');--> statement-breakpoint
ALTER TYPE "public"."qr_type" ADD VALUE 'menu';--> statement-breakpoint
CREATE TABLE "daily_close" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"business_date" date NOT NULL,
	"from_at" timestamp with time zone,
	"to_at" timestamp with time zone DEFAULT now() NOT NULL,
	"totals" jsonb NOT NULL,
	"cash_expected" integer NOT NULL,
	"cash_counted" integer NOT NULL,
	"float_amount" integer DEFAULT 0 NOT NULL,
	"note" text,
	"closed_by" text
);
--> statement-breakpoint
CREATE TABLE "dining_table" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"label" text NOT NULL,
	"area" text DEFAULT 'Main' NOT NULL,
	"seats" integer DEFAULT 4 NOT NULL,
	"token" text NOT NULL,
	"code_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "dining_table_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "expense" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"date" date NOT NULL,
	"category" text NOT NULL,
	"supplier" text,
	"description" text,
	"amount" integer NOT NULL,
	"method" text DEFAULT 'cash' NOT NULL,
	"receipt" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "inventory_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"unit" text NOT NULL,
	"unit_cost" double precision DEFAULT 0 NOT NULL,
	"on_hand" double precision DEFAULT 0 NOT NULL,
	"reorder_level" double precision DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "menu_category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"available_from" text,
	"available_to" text,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "menu_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"category_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"description" text,
	"description_ar" text,
	"price" integer NOT NULL,
	"image" text,
	"tags" text[] DEFAULT '{}' NOT NULL,
	"calories" integer,
	"sold_out" boolean DEFAULT false NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modifier_group" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"min_select" integer DEFAULT 0 NOT NULL,
	"max_select" integer DEFAULT 1 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "modifier_option" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"group_id" uuid NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"price" integer DEFAULT 0 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "order_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"order_id" uuid NOT NULL,
	"tab_id" uuid NOT NULL,
	"menu_item_id" uuid,
	"name" text NOT NULL,
	"name_ar" text,
	"unit_price" integer NOT NULL,
	"qty" integer NOT NULL,
	"mods" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"note" text,
	"unit_cost" integer DEFAULT 0 NOT NULL,
	"voided" boolean DEFAULT false NOT NULL,
	"void_reason" text
);
--> statement-breakpoint
CREATE TABLE "order" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"tab_id" uuid NOT NULL,
	"number" integer NOT NULL,
	"status" "order_status" DEFAULT 'new' NOT NULL,
	"source" text DEFAULT 'guest' NOT NULL,
	"note" text,
	"staff_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"tab_id" uuid NOT NULL,
	"method" "pay_method" NOT NULL,
	"provider" text,
	"provider_ref" text,
	"status" "pay_status" DEFAULT 'pending' NOT NULL,
	"amount" integer NOT NULL,
	"tip" integer DEFAULT 0 NOT NULL,
	"label" text,
	"staff_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"paid_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "recipe_line" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"menu_item_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"qty" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "restaurant" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"name_ar" text,
	"tagline" text,
	"tagline_ar" text,
	"logo" text,
	"brand_color" text DEFAULT '#c8f031' NOT NULL,
	"address" text,
	"phone" text,
	"cr_number" text,
	"tax_number" text,
	"currency" text DEFAULT 'QAR' NOT NULL,
	"timezone" text DEFAULT 'Asia/Qatar' NOT NULL,
	"service_bps" integer DEFAULT 0 NOT NULL,
	"tax_bps" integer DEFAULT 0 NOT NULL,
	"accepting_orders" boolean DEFAULT true NOT NULL,
	"guest_pay" boolean DEFAULT true NOT NULL,
	"pay_provider" text DEFAULT 'none' NOT NULL,
	"invoice_seq" integer DEFAULT 0 NOT NULL,
	"order_seq" integer DEFAULT 0 NOT NULL,
	"order_seq_date" text,
	"account_codes" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "restaurant_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "service_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"table_id" uuid,
	"kind" text NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "staff" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"name" text NOT NULL,
	"role" "staff_role" NOT NULL,
	"pin_hash" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "stock_move" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"inventory_item_id" uuid NOT NULL,
	"qty" double precision NOT NULL,
	"reason" "stock_reason" NOT NULL,
	"value" integer DEFAULT 0 NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tab" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"restaurant_id" uuid NOT NULL,
	"table_id" uuid,
	"kind" "tab_kind" DEFAULT 'dine_in' NOT NULL,
	"channel" text DEFAULT 'qr' NOT NULL,
	"status" "tab_status" DEFAULT 'open' NOT NULL,
	"guest_key" text NOT NULL,
	"customer_name" text,
	"customer_phone" text,
	"covers" integer,
	"discount" integer DEFAULT 0 NOT NULL,
	"discount_reason" text,
	"service_waived" boolean DEFAULT false NOT NULL,
	"subtotal" integer,
	"service_charge" integer,
	"tax" integer,
	"total" integer,
	"invoice_no" integer,
	"opened_by" uuid,
	"closed_by" uuid,
	"opened_at" timestamp with time zone DEFAULT now() NOT NULL,
	"closed_at" timestamp with time zone,
	"close_id" uuid
);
--> statement-breakpoint
ALTER TABLE "daily_close" ADD CONSTRAINT "daily_close_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dining_table" ADD CONSTRAINT "dining_table_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dining_table" ADD CONSTRAINT "dining_table_code_id_qr_code_id_fk" FOREIGN KEY ("code_id") REFERENCES "public"."qr_code"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "expense" ADD CONSTRAINT "expense_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_item" ADD CONSTRAINT "inventory_item_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_category" ADD CONSTRAINT "menu_category_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_item" ADD CONSTRAINT "menu_item_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "menu_item" ADD CONSTRAINT "menu_item_category_id_menu_category_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."menu_category"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modifier_group" ADD CONSTRAINT "modifier_group_item_id_menu_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."menu_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "modifier_option" ADD CONSTRAINT "modifier_option_group_id_modifier_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."modifier_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_order_id_order_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."order"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_tab_id_tab_id_fk" FOREIGN KEY ("tab_id") REFERENCES "public"."tab"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order_item" ADD CONSTRAINT "order_item_menu_item_id_menu_item_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_tab_id_tab_id_fk" FOREIGN KEY ("tab_id") REFERENCES "public"."tab"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "order" ADD CONSTRAINT "order_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_tab_id_tab_id_fk" FOREIGN KEY ("tab_id") REFERENCES "public"."tab"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment" ADD CONSTRAINT "payment_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_line" ADD CONSTRAINT "recipe_line_menu_item_id_menu_item_id_fk" FOREIGN KEY ("menu_item_id") REFERENCES "public"."menu_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_line" ADD CONSTRAINT "recipe_line_inventory_item_id_inventory_item_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "public"."inventory_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "restaurant" ADD CONSTRAINT "restaurant_owner_id_user_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "service_request" ADD CONSTRAINT "service_request_table_id_dining_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."dining_table"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff" ADD CONSTRAINT "staff_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_move" ADD CONSTRAINT "stock_move_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_move" ADD CONSTRAINT "stock_move_inventory_item_id_inventory_item_id_fk" FOREIGN KEY ("inventory_item_id") REFERENCES "public"."inventory_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tab" ADD CONSTRAINT "tab_restaurant_id_restaurant_id_fk" FOREIGN KEY ("restaurant_id") REFERENCES "public"."restaurant"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tab" ADD CONSTRAINT "tab_table_id_dining_table_id_fk" FOREIGN KEY ("table_id") REFERENCES "public"."dining_table"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tab" ADD CONSTRAINT "tab_opened_by_staff_id_fk" FOREIGN KEY ("opened_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tab" ADD CONSTRAINT "tab_closed_by_staff_id_fk" FOREIGN KEY ("closed_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "close_restaurant_number" ON "daily_close" USING btree ("restaurant_id","number");--> statement-breakpoint
CREATE INDEX "table_restaurant" ON "dining_table" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "expense_restaurant_date" ON "expense" USING btree ("restaurant_id","date");--> statement-breakpoint
CREATE INDEX "inventory_restaurant" ON "inventory_item" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "category_restaurant" ON "menu_category" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "item_restaurant" ON "menu_item" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "item_category" ON "menu_item" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "modgroup_item" ON "modifier_group" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "modoption_group" ON "modifier_option" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "orderitem_order" ON "order_item" USING btree ("order_id");--> statement-breakpoint
CREATE INDEX "orderitem_tab" ON "order_item" USING btree ("tab_id");--> statement-breakpoint
CREATE INDEX "order_restaurant_status" ON "order" USING btree ("restaurant_id","status");--> statement-breakpoint
CREATE INDEX "order_tab" ON "order" USING btree ("tab_id");--> statement-breakpoint
CREATE INDEX "payment_tab" ON "payment" USING btree ("tab_id");--> statement-breakpoint
CREATE INDEX "payment_restaurant_paid" ON "payment" USING btree ("restaurant_id","paid_at");--> statement-breakpoint
CREATE UNIQUE INDEX "payment_provider_ref" ON "payment" USING btree ("provider","provider_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_item_ingredient" ON "recipe_line" USING btree ("menu_item_id","inventory_item_id");--> statement-breakpoint
CREATE INDEX "restaurant_owner" ON "restaurant" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "request_restaurant" ON "service_request" USING btree ("restaurant_id","done");--> statement-breakpoint
CREATE INDEX "staff_restaurant" ON "staff" USING btree ("restaurant_id");--> statement-breakpoint
CREATE INDEX "stock_item_at" ON "stock_move" USING btree ("inventory_item_id","created_at");--> statement-breakpoint
CREATE INDEX "stock_restaurant_at" ON "stock_move" USING btree ("restaurant_id","created_at");--> statement-breakpoint
CREATE INDEX "tab_restaurant_status" ON "tab" USING btree ("restaurant_id","status");--> statement-breakpoint
CREATE INDEX "tab_table" ON "tab" USING btree ("table_id","status");--> statement-breakpoint
CREATE INDEX "tab_closed" ON "tab" USING btree ("restaurant_id","closed_at");