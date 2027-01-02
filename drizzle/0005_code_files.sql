CREATE TABLE "code_file" (
	"code_id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"data" text NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "code_file" ADD CONSTRAINT "code_file_code_id_qr_code_id_fk" FOREIGN KEY ("code_id") REFERENCES "public"."qr_code"("id") ON DELETE cascade ON UPDATE no action;