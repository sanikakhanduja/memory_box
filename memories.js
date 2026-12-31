/*
  Your memories — one per month, going clockwise around the board.

  Photos live in the  images/  folder. src is the filename without the
  extension (.jpg / .JPG / .jpeg / .png / .webp are all found automatically).

  caption → the text under the card (change it to whatever that month was)
  x, y    → where the card sits, as a fraction of the screen (0–1)
  w       → card width in px (at a 1470px-wide screen; scales with the window)
  rot     → tilt in degrees
  audio   → optional song file in audio/, without the extension, e.g. "audio/aug"
            (.mp3 / .m4a / .wav / .aac / .ogg are found automatically;
             if the file isn't there yet, the generated sound plays instead)
  song    → the song's name, shown in the player
  start   → optional: second to start the song from (e.g. 45 to skip the intro)
  end     → optional: second to loop back at (start: 0, end: 30 = first 30 sec on repeat)

  The photo's shape (portrait / landscape) is detected automatically.
  Editing this file resets the board to what's written here.
*/
window.MEMORIES = [
  { id: "jan",  caption: "january",    src: "images/jan",   x: 0.180, y: 0.215, w: 130, rot: -3,
    song: "espresso",
    audio: ["audio/jan", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/99/da/ff/99daffce-cdde-59c6-5ae0-7f922ce411a8/mzaf_5621292401829922816.plus.aac.p.m4a"] },
  { id: "feb",  caption: "february",   src: "images/feb",   x: 0.345, y: 0.190, w: 150, rot: -6,
    song: "dil chahta hai",
    audio: ["audio/feb", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fa/b7/81/fab78119-a64d-011b-7b12-86cec93956ff/mzaf_6150515912782371702.plus.aac.p.m4a"] },
  { id: "mar",  caption: "march",      src: "images/march", x: 0.515, y: 0.150, w: 120, rot: 2,
    song: "phir se ud chala",
    audio: ["audio/mar", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/62/18/40/62184006-a552-20c9-c649-0e4ddf89ef20/mzaf_15859590105678244902.plus.aac.p.m4a"] },
  { id: "apr",  caption: "april",      src: "images/apr",   x: 0.680, y: 0.180, w: 145, rot: -5,
    song: "katiya karun",
    start: 0, end: 30, // first 30 seconds (needs the full song in audio/apr — the preview is Apple's own 30-sec clip)
    audio: ["audio/apr", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9c/e7/cb/9ce7cbee-6178-d20f-3dd6-3585296cf891/mzaf_6642138755269447069.plus.aac.p.m4a"] },
  { id: "may",  caption: "may",        src: "images/may",   x: 0.845, y: 0.235, w: 190, rot: 6,
    song: "blinding lights",
    audio: ["audio/may", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/19/d6/60/19d660ff-e3a9-8377-15a3-ce4b28e89cac/mzaf_18422426156481158187.plus.aac.p.m4a"] },
  { id: "jun",  caption: "june",       src: "images/june",  x: 0.875, y: 0.540, w: 150, rot: 3,
    song: "feeling good",
    audio: ["audio/jun", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f3/1a/3a/f31a3a4f-2845-9f93-e0d6-b9789cf366f4/mzaf_9434510474122746904.plus.aac.p.m4a"] },
  { id: "jul",  caption: "july",       src: "images/july",  x: 0.745, y: 0.805, w: 150, rot: -6,
    song: "ilahi",
    audio: ["audio/jul", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/75/27/64/75276455-6751-e9d7-1187-b863a2ffefbc/mzaf_4313837125483855343.plus.aac.p.m4a"] },
  { id: "aug",  caption: "august",     src: "images/aug",   x: 0.610, y: 0.820, w: 150, rot: 4, song: "sunflower",
    // your own full-song file first (audio/aug.mp3 etc.), otherwise Apple's official 30-sec preview
    audio: ["audio/aug", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a"] },
  { id: "sep",  caption: "september",  src: "images/sept",  x: 0.400, y: 0.850, w: 175, rot: 0,
    song: "barsaat",
    audio: ["audio/sep", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0f/ac/8e/0fac8e2a-9ea1-42b1-6be4-a261b0b12511/mzaf_6978453566088092568.plus.aac.p.m4a"] },
  { id: "oct",  caption: "october",    src: "images/oct",   x: 0.225, y: 0.770, w: 120, rot: 2,
    song: "chaudhary",
    audio: ["audio/oct", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fd/42/25/fd422597-f844-3836-de80-36b3e52f05c3/mzaf_11288869725840835358.plus.aac.p.m4a"] },
  { id: "oct2", caption: "october, again", src: "images/oct2", x: 0.110, y: 0.680, w: 135, rot: -2,
    song: "jashn-e-bahaara",
    audio: ["audio/oct2", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/00/e9/75/00e975c7-13dd-9a94-d524-7d6332571359/mzaf_1322653884825135522.plus.aac.p.m4a"] },
  { id: "nov",  caption: "november",   src: "images/nov",   x: 0.145, y: 0.470, w: 165, rot: 3,
    song: "gallan goodiyaan",
    audio: ["audio/nov", "https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0a/b1/65/0ab165c2-5461-139b-3361-43d39f4f7f77/mzaf_13810064433892693288.plus.aac.p.m4a"] },
];
