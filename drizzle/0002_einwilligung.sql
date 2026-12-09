CREATE TABLE "einwilligung" (
	"user_id" text NOT NULL,
	"fassung" text NOT NULL,
	"erteilt_am" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "einwilligung_user_id_fassung_pk" PRIMARY KEY("user_id","fassung")
);
--> statement-breakpoint
ALTER TABLE "einwilligung" ADD CONSTRAINT "einwilligung_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;