PRAGMA foreign_keys=OFF;--> statement-breakpoint
CREATE TABLE `__new_channels` (
	`id` text PRIMARY KEY NOT NULL,
	`youtube_channel_id` text NOT NULL,
	`nickname` text DEFAULT '' NOT NULL,
	`videos_per_day` integer DEFAULT 6 NOT NULL,
	`content_style` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`highlight_color` text DEFAULT '' NOT NULL,
	`caption_face` text DEFAULT '' NOT NULL,
	`clip_top` integer,
	`caption_gap` integer,
	`comment_look` text DEFAULT '' NOT NULL,
	`access` text DEFAULT 'read' NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_channels`("id", "youtube_channel_id", "nickname", "videos_per_day", "content_style", "notes", "highlight_color", "caption_face", "clip_top", "caption_gap", "comment_look", "access", "created_at") SELECT "id", "youtube_channel_id", "nickname", "videos_per_day", "content_style", "notes", "highlight_color", "caption_face", "clip_top", "caption_gap", "comment_look", "access", "created_at" FROM `channels`;--> statement-breakpoint
DROP TABLE `channels`;--> statement-breakpoint
ALTER TABLE `__new_channels` RENAME TO `channels`;--> statement-breakpoint
PRAGMA foreign_keys=ON;--> statement-breakpoint
CREATE UNIQUE INDEX `channels_youtube_channel_id_unique` ON `channels` (`youtube_channel_id`);