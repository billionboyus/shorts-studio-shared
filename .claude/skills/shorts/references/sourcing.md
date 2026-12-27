# Sourcing a moment

Use this whenever the owner asks to find content, source footage, suggest a clip, or find a cleaner
version of something they share: a channel, style, topic, person, event, link, screenshot, or just
"find me something". Use what they give and make reasonable editorial choices about the rest.
Merged from the owner's sourcing prompt (2026-12-08) and what we learned in this workspace.

## Pick up the context

Start with the latest request, then the style's write-up in `analysis/<channel>/` and any newer
correction from the owner (a newer correction always outweighs an older reference). Read enough to
know **what makes a clip belong here**: an approved sample might show the channel likes a castmate's
reaction after a joke, an action that works with the sound off, or people the audience already knows.

For the Cine Vault style: film-cast moments on the current press tours,
following what is trending in film. Right now **Avengers: Doomsday and Dune: Part Three first**;
Hunger Games and other films when they have fresh moments. Good picks are candid, funny or sweet: a
gesture, an exchange or a reaction a fan would notice. Out: music-industry events, award brunches,
plain red-carpet arrivals, generic talk answers.

If there's no matching style, keep going: use the topic, or recent project work, and let strong
footage suggest the angle. No channel analysis is needed before sourcing a clip.

## Get the narrative

The default for every Short (the owner, 2026-12-10 and 2026-12-14): the angle comes from what
viewers are already saying, not only from what the clip shows.

- **Social posts** (Instagram, TikTok, X, Facebook, a reposted clip): read the post's own caption
  and its top comments. `yt-dlp --skip-download --write-info-json --write-comments <url>` gets both
  where the platform allows; where comments need a login, read the same moment's reposts and
  coverage instead.
- **YouTube:** when the video has its own caption or text on screen (a recreated Short), keep close
  to it as the channel's notes say. When it has no caption (an interview, a press clip, a film
  scene), read its top comments the same way.
- Pick the strongest comment by likes and by how well it reads as a one-sentence story; write the
  headline from it in the house form (one plain sentence, context first) and the reaction line as
  its punchline.
- Skip dark comments (abuse, death or trafficking jokes, a private child): take the next clean
  angle.
- **Fallback, the default when there's nothing to go on:** no caption, no comments, or only song
  lyrics, emoji and "first" comments. Then write the headline and reaction line from what happens in
  the clip itself: who does what, what is said (Whisper transcript), and the reaction. This is how
  Shorts were written before the comment rule, and it is still right whenever the post gives no
  story.
  It also applies when the caption's angle doesn't fit the footage (a guess the video doesn't show)
  or is crude.
- **A link the owner sends is always made** (the owner, 2026-12-14). Never skip it because its
  angle is weak, crude or unclear, or because it repeats a moment already made: use the fallback,
  and for a repeat take this post's own camera angle and a different headline. Ask the owner only
  when the post has no video at all or the subject is a private child.
- Write down which caption or comment the angle came from (its text and likes) in the pick and in
  `review.md`, or "from the clip" when the fallback was used.

## Newest first

Cine Vault posts within hours of the official pages. Start with what official channels and outlets
posted in the last 24–72 hours and look for the beat nobody has clipped yet. Older footage only when
nothing fresh works, and say it's older (a recent repost of old footage is not fresh).
Freshness never outranks the payoff: a fresh greeting, wave or pose with nothing happening is not a
pick (SKILL.md house rules, "A payoff beats freshness"). Name the setup and payoff for every
candidate; if none in the window has one, say so rather than shortlisting a weak moment.

## Find footage the obvious search would miss

Search for **where a moment could have happened**, not only for a clip already titled after the
joke: a repost is named after the line, while the original is "Full Press Conference",
"기자간담회 풀영상" or a 47-minute fan-event recording.

- **A topic or person:** list their appearances this week (press tour stops, panels, premieres,
  junkets, talk shows, fan events, airport arrivals) and the outlets that film them.
- **A reel or screenshot:** pull the clues first (names, mic logo, backdrop, clothing, a prop, a
  spoken phrase, a visible credit), combine them to identify the event, then find the full recording
  or another angle.
- **An open request:** go through recent uploads from people and outlets that film this material.
  Open promising videos even with ordinary titles; the moment may be a listener's face or what
  happens just after the apparent end.

Build queries from what you learn: `[person] + [event]`, then add a city, host, prop, outlet or a
short quoted phrase. **Overseas stops: use the local language** (Seoul: 어벤져스 둠스데이 내한,
기자간담회, 레드카펫, 직캠, and the cast's names in Korean). If one query keeps returning copies of the
same repost, switch to the event or the credited camera source.

Public sources only: no X, Instagram, TikTok or YouTube login. A gated post's visible clues lead to
other coverage of the same event.

**Search every platform, not just YouTube.** Studios and outlets post the candid press-tour beats to
TikTok and X first, often hours before YouTube. Work from the shell only (web search + `yt-dlp`);
never drive a browser on the owner's computer for sourcing.

- **TikTok (best fresh source):** sweep the latest posts of the accounts that film the tour, e.g.
  `marvel`, `marvelstudios`, `dunemovie`, `warnerbros`, `disneykorea`, `mtvuk`, `enews`, `people`,
  `etalkctv`, `fandango`, `rottentomatoes`, `comicbook`, `ontheredcarpet`, `fallontonight`,
  `ladbible`, `gq`, `vanityfair`, `sbsnews`; add the local accounts for an overseas stop:
  `yt-dlp --flat-playlist -I 1:25 --print "ACCOUNT|%(id)s|%(upload_date)s|%(duration)s|%(view_count)s|%(title).110s" https://www.tiktok.com/@ACCOUNT`,
  then keep the last few days and grep for cast and film names. Download one with
  `yt-dlp -o ACCOUNT_ID.mp4 https://www.tiktok.com/@ACCOUNT/video/ID` (a 403 is usually rate
  limiting: wait a few seconds and retry one at a time). Tag and search pages don't work.
- **X:** find posts with web search (`allowed_domains: x.com`), then fetch them through the
  `twitter.com/USER/status/ID` address (`x.com` sometimes fails to resolve). Timelines can't be
  listed without a login.
- **Official pages first, TikTok and Instagram** (the owner's rule, 9 Dec 2026, from BossClips):
  source from studio, film, cast-event and outlet accounts, posted the same day. On TikTok, sweep their
  latest posts with the command above. On Instagram, a public reel downloads with
  `yt-dlp -o ID.mp4 https://www.instagram.com/reel/ID/` (no login). yt-dlp can't list a profile
  (its Instagram profile extractor is broken), and web search doesn't surface new reels. So take reel
  links from the owner, from official accounts' cross-posts on TikTok, Threads and X, and from news
  coverage. Official Instagram accounts that posted fresh press-tour reels on 9 Dec:
  `marvel_uk` (Marvel UK & Ireland) and `city_news_service` (Shanghai).
- **Others:** Threads, Facebook and Weibo via web search; Naver TV and Kakao TV for Korean stops.
- TikTok uploads often carry the account's music or burned captions: note it in the edit plan (crop
  the captions, replace a copyrighted track with sound effects or a free bed).

Tools:
- List: `yt-dlp --flat-playlist --print "%(id)s|%(channel)s|%(upload_date)s|%(duration)s|%(view_count)s|%(title)s" "ytsearch20:QUERY"`
  (`ytsearchdate` returns nothing; use `ytsearch` and read the dates and view counts).
- Never pass `--extractor-args youtube:player_client=…`: it made every download fail.
- Small copy to watch: `yt-dlp -f 'bv*[height<=360]+ba/b' --merge-output-format mp4 -o ID.mp4 URL`
  (long recordings: `--download-sections "*START-END"`).

## Find the cut inside the recording

Watch the candidate with sound. For long recordings use chapters or a transcript to find the
section (`ffmpeg -i ID.mp4 -ar 16000 -ac 1 ID.wav`, then
`whisper-cli -m channel-shorts/models/ggml-small.bin -f ID.wav -l auto -osrt -ml 1 -sow`), then
look at it: `python3 channel-shorts/tools/contact_sheet.py ID.mp4 sheets/ID 0.5 START END`. **Watch
the person listening as well as the one speaking**: a transcript finds the question, not the face.

Name the **setup, payoff and ending**: where the viewer gets the context, the exact time of the
interesting thing, and where the response finishes naturally. Test the pick with **"Watch what ___
does right after ___."** It must land in **6–8 s** (setup + payoff), or tighten to that with jump
cuts between sentences; go longer only when it can't land otherwise. Describe the appeal plainly ("he gives the axe one last lift before putting
it back"), never "a funny moment with viral potential".

## Choose the best source for the edit

Discovery and sourcing are separate decisions. A fan repost can reveal the story; the event's or
outlet's own recording usually gives a cleaner picture, better sound and the extra second the ending
needs. Prefer, in order: the outlet or event's own upload, a full event recording, public coverage of
the same moment. Check `yt-dlp -F URL` for the best rendition; a beat too small to read at phone
size is out.

Verify an alternate source holds **the same exchange** by matching the order of gestures or words
(the same people on the same stage can have several exchanges). Compare versions for what this cut
needs: both faces in a reaction, hands and the object in a gesture, the complete last word, the
audience response.

Check it survives a vertical edit: note baked-in captions, logos, subtitles, music, missing audio or a
crop that hides the payoff. Record who filmed it and who uploaded it, and any reuse terms; mark
unknown permissions unverified. When the Short is for a named channel, first check that channel's
record of what it has already had (only that channel counts; another channel may reuse the content):
`python3 channel-shorts/tools/used_content.py check --channel "<name or @handle>" <source link> <recreated Short link>`.
It exits 1 and prints the match and its moment when the source or the Short it recreates was used there.
Also check the Library and recent `reviews/` batches for duplicates:
another upload of an exchange we already used is the same idea; a different moment from the same
event can work if you can say what's new.

## Show the picks

Follow any count or format the owner gives; otherwise let the footage decide how many. Lead with the
one you'd cut first and say why. For each:

- **Working title**: enough to recognise the moment.
- **Source and cut**: who filmed or posted it, a direct link, upload date, exact in/out (6–8 s) and
  the payoff time; the discovery link separately if it differs from the clean source.
- **What happens**: the visible action or audible exchange; keep a fan reading apart from fact.
- **Why it fits**: the channel's taste or the angle chosen.
- **Edit note**: the framing, sound or timing decision that makes or breaks the cut (where a punch-in
  helps, burned-in text to avoid, language that needs captions), plus a headline angle.

Only call a pick verified if you watched it; for an inaccessible lead, say what you confirmed and
what's missing. A sourcing-only request ends with the picks; cut when the owner asks.

## Things learned

- A big outlet's YouTube cut can leave out the viral moment (ComicBook.com's Dune 3 interview skips
  the kick its social clip shows). Check before assuming it's there, and say which source you used.
- A 3 s repost is usually cut from a longer outlet video. Read the watermark or logo, such as TikTok
  "@complexpop" or a mic flag, then list that account's uploads around the event date. Use
  `yt-dlp --flat-playlist --print "%(id)s|%(upload_date)s|%(duration)s|%(title)s" URL`. Titles often
  don't name the person ("The dance off we had no idea we needed"), so open each upload of the right
  length from those days, and Whisper them for the line.
- When YouTube refuses a download, try another format (`-f` with a different itag) before giving
  up. That got Ramsay's full Avengers kitchen video.
- Clips with an outlet's logo are fine. Reposts with someone else's caption baked in need it cropped
  off, or a cleaner source.
- Delete downloads, transcripts and sheets once the pick is made; keep only the chosen source in
  `channel-shorts/videos/<slug>/`.
