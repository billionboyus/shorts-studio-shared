CREATE TABLE `library_buckets` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`channel_id` text,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`channel_id`) REFERENCES `channels`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `library_buckets_name_unique` ON `library_buckets` (`name`);--> statement-breakpoint
CREATE TABLE `library_videos` (
	`id` text PRIMARY KEY NOT NULL,
	`path` text NOT NULL,
	`identity` text NOT NULL,
	`kind` text NOT NULL,
	`kind_locked` integer DEFAULT false NOT NULL,
	`bucket_id` text,
	`archived` integer DEFAULT false NOT NULL,
	`posted_channel` text,
	`posted_at` integer,
	`size` integer NOT NULL,
	`mtime_ms` integer NOT NULL,
	`duration` integer,
	`width` integer,
	`height` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`bucket_id`) REFERENCES `library_buckets`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `library_videos_path_unique` ON `library_videos` (`path`);--> statement-breakpoint
CREATE INDEX `library_videos_identity_idx` ON `library_videos` (`identity`);