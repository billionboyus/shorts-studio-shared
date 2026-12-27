-- The posting setting now counts videos a day instead of days between videos. The values the owner
-- entered already meant videos a day (6 for six a day), so they carry over unchanged.
ALTER TABLE `channels` RENAME COLUMN `cadence_days` TO `videos_per_day`;
