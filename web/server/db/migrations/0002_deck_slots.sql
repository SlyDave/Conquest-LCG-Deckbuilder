PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_decks` (
	`id` text PRIMARY KEY NOT NULL,
	`public_key` text NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`warlord_id` text NOT NULL,
	`ally_faction` text,
	`pledge_card_id` text,
	`synapse_card_id` text,
	`format_id` text,
	`visibility` text DEFAULT 'private' NOT NULL,
	`published_at` integer,
	`copied_from_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`warlord_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pledge_card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`synapse_card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`format_id`) REFERENCES `formats`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "decks_name_length" CHECK(length("__new_decks"."name") between 1 and 27)
);
--> statement-breakpoint
INSERT INTO `__new_decks`("id", "public_key", "owner_id", "name", "description", "warlord_id", "ally_faction", "pledge_card_id", "synapse_card_id", "format_id", "visibility", "published_at", "copied_from_id", "created_at", "updated_at") SELECT "id", "public_key", "owner_id", "name", "description", "warlord_id", "ally_faction", NULL, NULL, "format_id", "visibility", "published_at", "copied_from_id", "created_at", "updated_at" FROM `decks`;--> statement-breakpoint
DROP TABLE `decks`;--> statement-breakpoint
ALTER TABLE `__new_decks` RENAME TO `decks`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `decks_public_key_unique` ON `decks` (`public_key`);--> statement-breakpoint
CREATE INDEX `decks_owner_idx` ON `decks` (`owner_id`);--> statement-breakpoint
CREATE INDEX `decks_visibility_published_idx` ON `decks` (`visibility`,`published_at`);--> statement-breakpoint
CREATE INDEX `decks_warlord_idx` ON `decks` (`warlord_id`);--> statement-breakpoint
CREATE INDEX `decks_updated_idx` ON `decks` (`updated_at`);--> statement-breakpoint
UPDATE `decks` SET `pledge_card_id` = (SELECT `card_id` FROM `deck_cards` WHERE `deck_cards`.`deck_id` = `decks`.`id` AND `section` = 'pledge' LIMIT 1);--> statement-breakpoint
UPDATE `decks` SET `synapse_card_id` = (SELECT `card_id` FROM `deck_cards` WHERE `deck_cards`.`deck_id` = `decks`.`id` AND `section` = 'synapse' LIMIT 1);--> statement-breakpoint
DELETE FROM `deck_cards` WHERE `section` IN ('pledge', 'synapse');
