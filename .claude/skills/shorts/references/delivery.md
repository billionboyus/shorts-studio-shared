# Deliver a finished Short

## Into the Library

1. Put the reviewed final in the day's batch: `channel-shorts/reviews/<YYYY-MM-DD>/NN-<slug>.mp4`.
2. Add its entry to that folder's `plan.json` (a list):

   ```json
   {
     "file": "01-chalamet-beard.mp4",
     "title": "Timothée Chalamet STROKES Rylan's Beard Because Kids Told Him To 😭 #dune",
     "description": "HE ACTUALLY DID IT 😭\n\nKids fed the Dune: Part Three cast secret instructions during BBC Children in Need's interview with Rylan Clark.\n\n#dune #duneparthree #timotheechalamet #rylanclark #childreninneed #celebrity #funny #shorts",
     "tags": ["Dune Part Three", "Timothée Chalamet", "Rylan Clark", "Children in Need", "shorts"],
     "source": "https://www.youtube.com/watch?v=PRyOjZZws8I&t=201s",
     "channel": "@examplechannel"
   }
   ```

   `file` is the video's name alone (it sits beside `plan.json`), never a full path.
   `source` is the page the footage came from, with `&t=` at the cut where the site allows it (a list
   of links when the Short joins several sources); the Library shows it under the title. Or write a
   `publish.md` beside the work folder from [the template](../assets/publish-template.md), with the
   links under `## Source`.
   `channel` is the channel the Short is made for, as `channel-shorts/channels.json` lists it (its
   `@handle`, YouTube channel id or name). The Studio upload window selects it for you. Leave it
   out when the owner didn't name a channel.
   For a recreated Short, add `"inspired_by"` (the link to the Short it recreates) and `"moment"`
   (the source span used, e.g. `"1:37-1:53"`). After writing the entry, run
   `python3 channel-shorts/tools/used_content.py sync`: it rebuilds `channel-shorts/used/<handle>.json`,
   each channel's record of what it has had (delivered or posted, from plan.json and Studio uploads).
   Follow the style's title and description rules in its write-up (Cine Vault: name first, one CAPS
   phrase, one emoji; an ALL-CAPS hook line, then two or three sentences naming the people, the film
   and the event; about 15–20 tags). Credit the source outlet in the description.
   **Every title ends with one relevant hashtag** (the film, show or person the Short is about:
   `#dune`, `#avengersdoomsday`, `#pedropascal`), after the emoji, with the whole title at most
   100 characters.
   **Every description, in every style, ends the same way:** one line of **7–12 hashtags**
   (people, film or show, event, then broad ones like `#celebrity #funny #shorts`), and below them
   the disclaimer from `channel-shorts/disclaimer.txt`. Studio adds the disclaimer after the
   hashtags when it fills in the upload, so `plan.json` can stop at the hashtags; if you write it
   yourself, copy that file's text exactly so it isn't added twice. The upload window counts the
   hashtags.
3. Open the Studio Library and check the video shows as a final with that title. Files named
   `*_preview`, `*-workprint` or `*-draft` count as previews; folders named `rejected/` or `dropped/`
   are skipped.

## Uploading (only when the owner asks)

- From the Studio Library, open the video and choose **Upload to YouTube…**. Only channels with full
  access can take uploads. Check the destination, title, description and tags against `plan.json`,
  and the visibility or schedule the owner asked for (a schedule starts private and goes public at
  the set time).
- **A batch from the terminal** (the owner's call, 11 Dec 2026): `pnpm --dir studio upload` sends
  delivered files through the same upload service, with each file's `plan.json` title,
  description, tags and channel, in the order given. Always run `--dry-run` first and read it back:

  ```bash
  pnpm --dir studio upload --dry-run --at 2026-12-12T12:00 --every 2h channel-shorts/reviews/2026-12-12/0*.mp4
  ```

  Then run the same command without `--dry-run`. `--channel "<name>"` overrides the plan's channel,
  `--privacy` sets visibility for files not scheduled. It checks every file before sending any and
  stops at the first failure. Leave a gap of at least 15 minutes before the first scheduled time.
- After the upload, check **Uploads** for the video and its link. Studio files the video in the
  channel's bucket.
- If the owner posts it themselves, use **Mark as posted** in the Library so Studio records it.
- Studio never edits, deletes or changes the visibility of a video already on YouTube.
