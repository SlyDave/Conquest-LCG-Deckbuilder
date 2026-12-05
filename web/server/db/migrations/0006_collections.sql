CREATE TABLE `user_packs` (
	`user_id` text NOT NULL,
	`pack_id` text NOT NULL,
	`quantity` integer DEFAULT 1 NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`user_id`, `pack_id`),
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "user_packs_quantity_range" CHECK("user_packs"."quantity" between 1 and 3)
);
--> statement-breakpoint
ALTER TABLE `packs` ADD `kind` text DEFAULT 'war-pack' NOT NULL;