CREATE TABLE `auth_identities` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`provider` text NOT NULL,
	`provider_user_id` text NOT NULL,
	`password_hash` text,
	`created_at` integer NOT NULL,
	`last_used_at` integer,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `auth_identities_provider_subject_idx` ON `auth_identities` (`provider`,`provider_user_id`);--> statement-breakpoint
CREATE INDEX `auth_identities_user_idx` ON `auth_identities` (`user_id`);--> statement-breakpoint
CREATE TABLE `card_errata` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text NOT NULL,
	`source` text NOT NULL,
	`published_in_pack_id` text,
	`changes` text NOT NULL,
	`image` text,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`published_in_pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `card_errata_card_source_idx` ON `card_errata` (`card_id`,`source`);--> statement-breakpoint
CREATE TABLE `card_keywords` (
	`card_id` text NOT NULL,
	`keyword` text NOT NULL,
	`value` integer,
	PRIMARY KEY(`card_id`, `keyword`),
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `card_keywords_keyword_idx` ON `card_keywords` (`keyword`);--> statement-breakpoint
CREATE TABLE `card_ratings` (
	`card_id` text NOT NULL,
	`user_id` text NOT NULL,
	`stars` integer NOT NULL,
	`updated_at` integer NOT NULL,
	PRIMARY KEY(`card_id`, `user_id`),
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "card_ratings_stars_range" CHECK("card_ratings"."stars" between 1 and 5)
);
--> statement-breakpoint
CREATE TABLE `card_traits` (
	`card_id` text NOT NULL,
	`trait` text NOT NULL,
	PRIMARY KEY(`card_id`, `trait`),
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `card_traits_trait_idx` ON `card_traits` (`trait`);--> statement-breakpoint
CREATE TABLE `card_view_counts` (
	`card_id` text NOT NULL,
	`day` text NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	PRIMARY KEY(`card_id`, `day`),
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `cards` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`faction` text NOT NULL,
	`loyalty` text NOT NULL,
	`type` text NOT NULL,
	`is_pledge` integer DEFAULT false NOT NULL,
	`unique` integer DEFAULT false NOT NULL,
	`cost` integer,
	`command` integer,
	`attack` integer,
	`health` integer,
	`shields` integer,
	`text` text,
	`pack_id` text NOT NULL,
	`quantity_in_pack` integer,
	`deck_limit` integer DEFAULT 3 NOT NULL,
	`image` text,
	`attachment` text,
	`legacy_code` text,
	FOREIGN KEY (`pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cards_slug_unique` ON `cards` (`slug`);--> statement-breakpoint
CREATE INDEX `cards_name_idx` ON `cards` (`name`);--> statement-breakpoint
CREATE INDEX `cards_faction_type_idx` ON `cards` (`faction`,`type`);--> statement-breakpoint
CREATE INDEX `cards_pack_idx` ON `cards` (`pack_id`);--> statement-breakpoint
CREATE TABLE `clarifications` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text,
	`planet_id` text,
	`position` integer NOT NULL,
	`text` text NOT NULL,
	`source` text,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`planet_id`) REFERENCES `planets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "clarifications_one_target" CHECK(("clarifications"."card_id" is null) <> ("clarifications"."planet_id" is null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `clarifications_card_position_idx` ON `clarifications` (`card_id`,`planet_id`,`position`);--> statement-breakpoint
CREATE TABLE `comments` (
	`id` text PRIMARY KEY NOT NULL,
	`target_type` text NOT NULL,
	`target_id` text NOT NULL,
	`author_id` text NOT NULL,
	`body` text NOT NULL,
	`created_at` integer NOT NULL,
	`edited_at` integer,
	`deleted_at` integer,
	`deleted_by_id` text,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`deleted_by_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `comments_target_idx` ON `comments` (`target_type`,`target_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `comments_created_idx` ON `comments` (`created_at`);--> statement-breakpoint
CREATE TABLE `cycles` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`release_order` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `cycles_slug_unique` ON `cycles` (`slug`);--> statement-breakpoint
CREATE TABLE `deck_cards` (
	`deck_id` text NOT NULL,
	`card_id` text NOT NULL,
	`section` text NOT NULL,
	`quantity` integer NOT NULL,
	PRIMARY KEY(`deck_id`, `card_id`),
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	CONSTRAINT "deck_cards_quantity_positive" CHECK("deck_cards"."quantity" > 0)
);
--> statement-breakpoint
CREATE INDEX `deck_cards_card_idx` ON `deck_cards` (`card_id`);--> statement-breakpoint
CREATE TABLE `deck_likes` (
	`deck_id` text NOT NULL,
	`user_id` text NOT NULL,
	`created_at` integer NOT NULL,
	PRIMARY KEY(`deck_id`, `user_id`),
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `deck_likes_user_idx` ON `deck_likes` (`user_id`);--> statement-breakpoint
CREATE TABLE `deck_tags` (
	`deck_id` text NOT NULL,
	`tag` text NOT NULL,
	PRIMARY KEY(`deck_id`, `tag`),
	FOREIGN KEY (`deck_id`) REFERENCES `decks`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `decks` (
	`id` text PRIMARY KEY NOT NULL,
	`public_key` text NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`warlord_id` text NOT NULL,
	`ally_faction` text,
	`format_id` text,
	`visibility` text DEFAULT 'private' NOT NULL,
	`published_at` integer,
	`copied_from_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`warlord_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`format_id`) REFERENCES `formats`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `decks_public_key_unique` ON `decks` (`public_key`);--> statement-breakpoint
CREATE INDEX `decks_owner_idx` ON `decks` (`owner_id`);--> statement-breakpoint
CREATE INDEX `decks_visibility_published_idx` ON `decks` (`visibility`,`published_at`);--> statement-breakpoint
CREATE INDEX `decks_warlord_idx` ON `decks` (`warlord_id`);--> statement-breakpoint
CREATE TABLE `faq_related` (
	`id` text PRIMARY KEY NOT NULL,
	`faq_id` text NOT NULL,
	`card_id` text,
	`planet_id` text,
	FOREIGN KEY (`faq_id`) REFERENCES `faqs`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`planet_id`) REFERENCES `planets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "faq_related_one_target" CHECK(("faq_related"."card_id" is null) <> ("faq_related"."planet_id" is null))
);
--> statement-breakpoint
CREATE INDEX `faq_related_faq_idx` ON `faq_related` (`faq_id`);--> statement-breakpoint
CREATE INDEX `faq_related_card_idx` ON `faq_related` (`card_id`);--> statement-breakpoint
CREATE TABLE `faqs` (
	`id` text PRIMARY KEY NOT NULL,
	`card_id` text,
	`planet_id` text,
	`position` integer NOT NULL,
	`question` text NOT NULL,
	`answer` text NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`planet_id`) REFERENCES `planets`(`id`) ON UPDATE no action ON DELETE cascade,
	CONSTRAINT "faqs_one_target" CHECK(("faqs"."card_id" is null) <> ("faqs"."planet_id" is null))
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faqs_card_position_idx` ON `faqs` (`card_id`,`planet_id`,`position`);--> statement-breakpoint
CREATE TABLE `format_bans` (
	`format_id` text NOT NULL,
	`card_id` text NOT NULL,
	`category` text,
	PRIMARY KEY(`format_id`, `card_id`),
	FOREIGN KEY (`format_id`) REFERENCES `formats`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `formats` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`description` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `formats_slug_unique` ON `formats` (`slug`);--> statement-breakpoint
CREATE TABLE `packs` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`cycle_id` text NOT NULL,
	`release_order` integer NOT NULL,
	`official` integer DEFAULT true NOT NULL,
	FOREIGN KEY (`cycle_id`) REFERENCES `cycles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `packs_slug_unique` ON `packs` (`slug`);--> statement-breakpoint
CREATE INDEX `packs_cycle_idx` ON `packs` (`cycle_id`);--> statement-breakpoint
CREATE TABLE `planets` (
	`id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`name` text NOT NULL,
	`sector` text,
	`material` integer DEFAULT false NOT NULL,
	`technology` integer DEFAULT false NOT NULL,
	`strongpoint` integer DEFAULT false NOT NULL,
	`resources` integer DEFAULT 0 NOT NULL,
	`cards` integer DEFAULT 0 NOT NULL,
	`text` text,
	`commit_text` text,
	`cycle_id` text NOT NULL,
	`pack_id` text,
	`image` text,
	`legacy_code` text,
	FOREIGN KEY (`cycle_id`) REFERENCES `cycles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pack_id`) REFERENCES `packs`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `planets_slug_unique` ON `planets` (`slug`);--> statement-breakpoint
CREATE TABLE `signature_squads` (
	`warlord_id` text NOT NULL,
	`card_id` text NOT NULL,
	`quantity` integer NOT NULL,
	PRIMARY KEY(`warlord_id`, `card_id`),
	FOREIGN KEY (`warlord_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` text PRIMARY KEY NOT NULL,
	`username` text NOT NULL,
	`display_name` text,
	`avatar` text,
	`bio` text,
	`role` text DEFAULT 'user' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_username_lower_idx` ON `users` (lower("username"));--> statement-breakpoint
CREATE TABLE `warlord_details` (
	`card_id` text PRIMARY KEY NOT NULL,
	`bloodied_attack` integer,
	`bloodied_health` integer,
	`bloodied_text` text,
	`bloodied_image` text,
	`starting_cards` integer NOT NULL,
	`starting_resources` integer NOT NULL,
	FOREIGN KEY (`card_id`) REFERENCES `cards`(`id`) ON UPDATE no action ON DELETE cascade
);
