---
name: channel-analyzer
description: Analyze a YouTube channel's recent Shorts against its own performance, find the topics and treatments that repeat in its winners, and write the channel's style up under analysis/<channel>/ so the shorts skill can render in it. Use when the owner names a channel to study or learn a style from.
---

# Channel analyzer

Adapted from the reference repo. Output goes to `analysis/<channel>/` as a written report only; see
`analysis/README.md`.

## Performance

Confirm the channel's identity (handle and channel ID). Record when you looked, the links, the sample
size and the date range. List the latest uploads in order
(`yt-dlp --flat-playlist --print "%(id)s|%(upload_date)s|%(view_count)s|%(duration)s|%(title)s" URL/shorts`).
Separate Shorts from long-form and lives before comparing.

Compare each Short with uploads of a similar age: its views against that group's median, with its
age. Flag very young uploads as volatile. One snapshot can rank breakouts; it can't show retention or
traffic sources, so say so. Group titles by their actual premise and look at winners, near-misses and
sample sizes before calling a pattern repeatable. Put the link beside every claim.

## Style

Watch representative Shorts, not just titles. Measure the layout at 1080×1920 (where the brand block,
headline, clip and reaction line sit, fonts and sizes), caption voice, length, opening frame, sound
and sourcing. Separate the recurring layout from one-off variations.

## Write-up

Save `analysis/<channel>/<channel>-<style>.md` with: the performance table (dates, views, ages, median
multiples, links), what repeats in the winners, the measured layout, caption and title rules, sourcing,
and what our renderers support or would need. Add the style to `channel-shorts/styles/styles.json` with
`spec` and `analysis` pointing at it so it shows under Content styles in Studio.

**Don't keep frames.** Extract frames or contact sheets only while analysing, and delete them once the
write-up is done (`analysis/README.md`).

For an analysis-only request, report the findings directly. If the owner then wants Shorts in that
style, continue with the **shorts** skill.
