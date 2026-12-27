# Brag plan: SoundScraper

## The answers

- **What is it?** A small app that turns a playlist link into mp3 files: paste the link, see every track, click a track to save it.
- **Who is it for, and what does it do for them?** Anyone whose music lives in a streaming playlist and who wants the songs as files on their own machine.
- **What sets it apart?** It takes Spotify, YouTube and YouTube Music playlist links, needs no Spotify login, and is one click per song.
- **Most impressive or funniest claim?** The escalation: 42 tracks, 42 clicks, 42 mp3s. And the README's own disclaimer, played straight: "Built for educational purposes only."
- **Visual hook?** The app's white link box, filling the screen, with a playlist link typing into it. The dark screen then turns out to be the card itself.
- **Real UI to show?** The real app, driven for real: link box, Get Playlist, the loading box, the track list, the list-only view, download buttons going green → yellow → purple.
- **Tone?** `default`: punchy, playful, clean, with one deadpan line at the end.
- **Share caption?** "Your playlist is just a link. SoundScraper turns it into mp3s."

## Angle

Your playlist is just a link. SoundScraper turns it into a folder of mp3s, one click per song.

## Visual identity (all from the app's own code)

- Card colour `#2c2d31`, accent green `#1ed760`, "saved" purple `#7e78ff`, the page gradient `#48E0E8` → `#D65E5B`.
- Font: Manrope (the app's font), 800 for headlines.
- Motif: pills. The link box, the buttons, the track rows and the playlist name are all pill-shaped, so the video's own labels are pills too.

## How the product is shown

The video is the real app (its production build) running in headless Chrome. Nothing in the card is redrawn:
the timeline types into the real link box and clicks the real buttons, and the app's backend is played by the
render script, which answers with a playlist and releases each "saved" answer on a beat.

Stand-ins, on purpose: the playlist ("Late Night Drive"), its 42 songs, its artists and its cover are made up,
and so is the playlist id in the link. The "Downloads" panel on the right is the video's own illustration of
the folder the app saves into; the file names in it are the made-up song names.

## Music

120 BPM, 4/4, C major (Am – F – C – G, ending F → C). One beat is 0.5s = 15 frames, one bar is 2s, the video is
10 bars. Every cut and every click below lands on a beat (or an eighth note for the fast clicks).
Sound effects are written into the track: typing ticks, clicks and the "saved" chimes are notes of the bar's chord.

## Storyboard (20s, 30fps, 1920×1080)

| Time | Bars | Scene | On screen | Sound |
|---|---|---|---|---|
| 0.0–4.0 | 1–2 | **Hook** | Dark screen. The app's link box, huge. "Your playlist is just a link." The link types in (0.75–1.75). At 2.0: "Turn it into mp3s." | Pad, soft keys, typing ticks; a pulse and a riser from 2.0 |
| 4.0–6.0 | 3 | **Reveal** | The dark screen shrinks into the card on the app's gradient. "Meet SoundScraper." Pills pop on beats: Spotify, YouTube, YouTube Music. Pointer clicks GET PLAYLIST at 5.0; the app's loading box. | Drop: drums and bass in; click |
| 6.0–8.0 | 4 | **Highlight 1** | The tracks arrive. "Every track, listed." At 7.0 the pointer hides the link box and the list doubles in height. | Rising run as rows land; click |
| 8.0–12.0 | 5–6 | **Highlight 2** | Camera pushes in on the list. "One click. One mp3." Clicks at 8.5, 9.0, 9.5; ticks turn purple at 10.0, 10.5, 11.0 and each file flies into a Downloads panel. | Lead joins; three clicks, three rising chimes |
| 12.0–16.0 | 7–8 | **Highlight 3** | "Keep clicking." / "42 tracks. 42 mp3s." Four fast clicks, four ticks, the list scrolls, four more. The counter reaches 11 mp3s. | Busier hats, chimes in runs, riser into 16.0 |
| 16.0–20.0 | 9–10 | **Outro** | Dark screen. "SoundScraper". "Paste. Click. mp3." (16.5, 16.75, 17.0). The repo link in a white pill (17.5). Fine print at 18.0: "Built for educational purposes only." | Hit at 16.0, three plucks, final chord at 18.0 ringing out |

Durations: 4 + 2 + 2 + 4 + 4 + 4 = 20s.

Transitions: 4.0 the screen morphs into the card (old text out first, then the card's parts in);
8.0 one continuous camera move, the right-hand text leaves before the new text enters;
16.0 the card's colour wipes over the whole screen, then the outro text enters.
