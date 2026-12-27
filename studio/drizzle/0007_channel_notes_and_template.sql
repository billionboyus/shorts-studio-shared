ALTER TABLE `channels` ADD `notes` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `channels` ADD `highlight_color` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `channels` ADD `caption_face` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `channels` ADD `clip_top` integer;--> statement-breakpoint
ALTER TABLE `channels` ADD `caption_gap` integer;