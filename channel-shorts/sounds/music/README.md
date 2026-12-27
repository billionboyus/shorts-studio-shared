# Music beds (free to use with credit)

Tracks by Kevin MacLeod (incompetech.com), licensed under Creative Commons Attribution 4.0:
free to use in monetized YouTube videos and Shorts, as long as the description credits the track.

- **Credit required.** Each track's exact credit line is in `../index.json` (`credit`). Put it in the
  upload description (in `plan.json` or `publish.md`) of every Short that uses the track.
- **Use these when a clip's own audio is a copyrighted song.** Don't use "no copyright" tracks from
  random uploads: "no copyright" is a label, not a licence.
- **How to use one:** pass it as the song with `"sound": {"clip": "mute", "song": "<path>.wav", "song_start": <seconds>}`.
  It replaces the clip's sound and carries the Short from the first frame; the effects still go on
  their beats over it.
- **New tracks:** add only CC BY 4.0 (or YouTube Audio Library "attribution not required") tracks.
  Convert to 48 kHz stereo wav at -16 LUFS, and add an `index.json` entry with `source`, `license`
  and `credit`.
