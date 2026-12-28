# Changelog

All notable changes are recorded here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/).

## Unreleased (room update)
- Removed the explainer copy on the year slider, and the "example year" toggle on the recap page. Fixed the home greeting note overflowing on narrow screens.
- Cloud save (optional, free tier): email and password sign-in and one private snapshot per person, merged across devices. Off unless the site is built with `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Tested against a mock, not a live project. Not end-to-end encrypted; the sign-up box says so.
- Vision board: a Collage template (edge-to-edge photos, big next-year number, paper snippets, flowers), and "Import from my gallery" to bring in a finished board picture. Both stay on this device.
- Room is the mockup picture with hotspots; house colour tints it; a short original sample song can be added from "Make it yours".
- "Open when" letters: courage, low days, doubt, feeling lost, missing someone, proud, anytime, or your own words. No date. A matching diary feeling highlights the letter; "Keep it for next time" re-seals it. The seal is your own word and the UI says so.
- Room art pass: string lights, ivy shelf, candle, pen cup, desk calendar for next year ("Your year"), glasses on books, sheer curtain, open casement, rug and chair blanket.
- "Change the view": choose the window's place (town, Paris, sea, mountains, green hills), time of day and weather. Saved on this device only.

## Unreleased

- The room is now a wooden desk by an open window, drawn in SVG: lamp (tap to switch), coffee, an open diary, books for your year, a letter, a radio, a plant that grows with use, a cork vision board and a wall picture you choose yourself. The sky outside follows the real time of day and weather. Wall colour is yours to pick.
- Tomorrow FM host is now 33 recorded voice clips (Kokoro, Apache-2.0, voice af_nicole) instead of live text-to-speech, which many phones and in-app viewers silently block. Clips are chosen by time of day and your last feeling. They cannot say your name, so your name and dream appear as text. See `scripts/host`.
- The room fits one screen on a phone. The vision board on the wall is no longer cropped (it is portrait now). The wall picture is chosen on its own by tapping the frame, separate from the diary.
- Radio plays one soft chime when it starts, asks iPhones for playback audio so the silent switch does not mute it, and says so if the browser still holds sound back. The Index menu shows the build time so you can tell which version you are on.
- Room feels like yours: a framed picture from your diary on the wall, your name on the diary and the envelope, a mug in the colour of how you last felt, a pulsing dot on the diary until you write today, a wall colour choice in Make it yours, and a note that mentions today's page and your streak.
- Vision board now fits the page width only, so it is not cut off in phone viewers, and a finger on empty board space scrolls the page.
- FM host says why it is silent (no voice installed, or the viewer blocks speech) instead of failing quietly.
- Simpler home: the room now has six things (diary, vision board, letters, window, radio, your year). Postcards, receipts, proof photos, calendar, sky and the drawer are no longer linked from the room or menu; their pages still exist at their old addresses.
- Phone fixes: object labels are always visible on touch screens, the vision board comes first on its page, the nameplate sits in the room instead of floating over it.
- One vision board style (the cork wall). Boards saved in other styles still open.
- Diary rewritten: free writing any time (several pages a day), pick up to three feelings, say what it was about, one picture a day, a Pages timeline, a Photos wall, and an Understand tab that describes your patterns (by weekday, time of day, topic, words). It is plain arithmetic on this device, says when there is too little data, and is not medical advice.
- Year recap now includes how the year felt and diary pictures.
- Tomorrow FM host: a few spoken lines from your name and words, read by your device's own voices (speechSynthesis). Starts only when you press the button.
- Room personal touches: a brass nameplate (house name, a line over the door, "Day N in this house") and a house song. The song is a title and artist you type, plus an optional audio file you add yourself (up to 12 MB). The file stays in this browser (local `media` store, database version 2), is never uploaded or put in backups, and plays only when you press play.
- One guided start at `/begin` (also `/welcome`): you, a vision board template filled with your words, your letter, then a "a year later" scrubber showing what happens, and a single Seal button.
- Four ready-made vision board templates (`src/lib/templates.ts`) that open in the normal editor.
- Letters for two: a shareable link carries the letter inside it (no server). The open date is a courtesy, not security.
- A "Your year" page (`/recap`): real counts from what is saved on the device, an image download, and a clearly labelled example year.
- A craft drawer on the vision board: make polaroids with your own caption, stick 14 die-cut stickers, 6 washi tapes, coloured notes and hand-lettered labels by tapping or dragging, with a little drop and paper-tick sound. A Share button sends the board image.
- Six board templates (cork wall with polaroids and pins, golden hour, quiet garden, night desk, linen collage, film roll) built from all of the person's photos and words; private writing is never put on a board. Shared images carry a small "made with Dear Tomorrow" signature.
- Kept postcards, receipts and photos are pinned straight onto the vision board; the drawer no longer lists boards.
- Fixed the postcard flip showing both sides at once (a CSS filter was flattening the 3D flip).

## [Unreleased]

### Added
- Room: a brass nameplate with a house name, a line over the door, and "Day N in this house". Edit it from "Make it yours".
- The song of this house: type a title and artist, and optionally add your own audio file (up to 12 MB). The file stays in this browser (new local `media` store, database version 2), is never uploaded or included in backups, and only plays when you press play.

## [0.1.0] - 2026-12-25

First public release. Phase 1 of the roadmap.

### Added
- Cinematic envelope landing: wax seal breaks, flap opens, letter unfolds. Reduced-motion and skip supported.
- Eight-page scrapbook onboarding (name, morning, three wishes, what you want more of, what to leave behind, photos, atmosphere, meeting date).
- The Someday Room: an illustrated main menu with desktop and mobile layouts, a live window, a plant that grows with use, and a candle at dusk.
- Five time-of-day atmospheres (morning, rainy afternoon, golden hour, blue hour, midnight) with procedural weather.
- The Foggy Window: write on fogged glass and let it go. Nothing is stored.
- Receipts from the Future and Postcards from Someday: template-generated, drawn to canvas, downloadable.
- Vision board editor on Fabric.js with five formats, autosave and PNG export.
- Tomorrow FM: Web Audio ambient mixer (six layers, four stations) and a focus timer.
- Midnight Post Office (device-sealed letters), Proof of Becoming (camera or upload), Diary, Calendar, private lantern sky, the drawer.
- Backup and restore (validated JSON), storage meter, persistence request, erase-all.
- Behind the Magic and Community pages, quiet GitHub links.
- Open-source scaffolding: MIT licence with asset notice, contribution docs, issue forms, CI, Cloudflare Pages config.
- Optional Supabase schema with row-level security and server-side letter sealing (not yet wired into the interface).
