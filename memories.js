/*
  Your memories — in month order, going clockwise around the board.

  Photos live in the  images/  folder. src is the filename without the
  extension (.jpg / .JPG / .jpeg / .png / .webp are all found automatically).

  month   → shown at the top when the photo is in the centre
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
  { id: "jan", month: "january", caption: "coffee first, always ☕", src: "images/jan", x: 0.235, y: 0.14, w: 108, rot: -3,
    song: "espresso",
    audio: ["audio/jan","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/99/da/ff/99daffce-cdde-59c6-5ae0-7f922ce411a8/mzaf_5621292401829922816.plus.aac.p.m4a"] },
  { id: "feb", month: "february", caption: "a whole boat of sushi 🍣", src: "images/feb-sushi.jpg", x: 0.355, y: 0.15, w: 108, rot: 3,
    song: "sugar",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1b/3f/68/1b3f68e0-3c42-f367-cd0f-e46c746e0668/mzaf_15052021441666328650.plus.aac.p.m4a"] },
  { id: "feb2", month: "february", caption: "with friends 🫶", src: "images/feb-friends.jpg", x: 0.472, y: 0.135, w: 92, rot: -3,
    song: "dil chahta hai",
    audio: ["audio/feb","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fa/b7/81/fab78119-a64d-011b-7b12-86cec93956ff/mzaf_6150515912782371702.plus.aac.p.m4a"] },
  { id: "mar", month: "march", caption: "chasing sunsets 🌅", src: "images/march", x: 0.585, y: 0.15, w: 108, rot: 2,
    song: "phir se ud chala",
    audio: ["audio/mar","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/62/18/40/62184006-a552-20c9-c649-0e4ddf89ef20/mzaf_15859590105678244902.plus.aac.p.m4a"] },
  { id: "apr", month: "april", caption: "butter chicken 🍛", src: "images/apr", x: 0.7, y: 0.14, w: 108, rot: -4,
    song: "katiya karun", start: 0, end: 30,
    audio: ["audio/apr","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/9c/e7/cb/9ce7cbee-6178-d20f-3dd6-3585296cf891/mzaf_6642138755269447069.plus.aac.p.m4a"] },
  { id: "may", month: "may", caption: "in hyderabad 🌆", src: "images/may", x: 0.822, y: 0.135, w: 140, rot: 4,
    song: "blinding lights",
    audio: ["audio/may","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/19/d6/60/19d660ff-e3a9-8377-15a3-ce4b28e89cac/mzaf_18422426156481158187.plus.aac.p.m4a"] },
  { id: "may2", month: "may", caption: "RCB day 🏏", src: "images/may-rcb.jpg", x: 0.937, y: 0.16, w: 92, rot: -3,
    song: "udta punjab",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/44/62/cc/4462ccc6-08b4-4c01-686a-c814555848cd/mzaf_13074092722891585808.plus.aac.p.m4a"] },
  { id: "jun", month: "june", caption: "microsoft intern 💻", src: "images/june", x: 0.785, y: 0.4, w: 108, rot: 3,
    song: "feeling good",
    audio: ["audio/jun","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f3/1a/3a/f31a3a4f-2845-9f93-e0d6-b9789cf366f4/mzaf_9434510474122746904.plus.aac.p.m4a"] },
  { id: "jun2", month: "june", caption: "internship day 🎉", src: "images/june-internship.jpg", x: 0.918, y: 0.395, w: 135, rot: -3,
    song: "aashayein",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/7c/32/d5/7c32d535-470b-51b4-8769-8fe8f567ae82/mzaf_7953698344241214522.plus.aac.p.m4a"] },
  { id: "jul", month: "july", caption: "window seat, every time ✈️", src: "images/july", x: 0.905, y: 0.635, w: 106, rot: 4,
    song: "ilahi",
    audio: ["audio/jul","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/75/27/64/75276455-6751-e9d7-1187-b863a2ffefbc/mzaf_4313837125483855343.plus.aac.p.m4a"] },
  { id: "jul2", month: "july", caption: "corporate baddie 💅", src: "images/july-corporate.jpg", x: 0.775, y: 0.655, w: 106, rot: -3,
    song: "confident",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/07/cb/fb/07cbfb30-c841-2f3e-4b84-9f95ef9fc97e/mzaf_16831297100149899407.plus.aac.p.m4a"] },
  { id: "aug", month: "august", caption: "marvel night 🍿", src: "images/aug", x: 0.905, y: 0.895, w: 132, rot: 3,
    song: "sunflower",
    audio: ["audio/aug","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/98/f0/d6/98f0d67e-f8bf-762d-cac7-1c6b3b6b35dd/mzaf_4543283896248560946.plus.aac.p.m4a"] },
  { id: "sep", month: "september", caption: "fest day 🎶", src: "images/sept", x: 0.75, y: 0.885, w: 138, rot: -2,
    song: "barsaat",
    audio: ["audio/sep","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0f/ac/8e/0fac8e2a-9ea1-42b1-6be4-a261b0b12511/mzaf_6978453566088092568.plus.aac.p.m4a"] },
  { id: "oct", month: "october", caption: "the fort, all lit up ✨", src: "images/oct", x: 0.61, y: 0.845, w: 98, rot: 3,
    song: "chaudhary",
    audio: ["audio/oct","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/fd/42/25/fd422597-f844-3836-de80-36b3e52f05c3/mzaf_11288869725840835358.plus.aac.p.m4a"] },
  { id: "oct2", month: "october", caption: "traditional 🧡", src: "images/oct2", x: 0.47, y: 0.865, w: 138, rot: -3,
    song: "jashn-e-bahaara",
    audio: ["audio/oct2","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/00/e9/75/00e975c7-13dd-9a94-d524-7d6332571359/mzaf_1322653884825135522.plus.aac.p.m4a"] },
  { id: "nov", month: "november", caption: "diwali 🪔", src: "images/nov", x: 0.335, y: 0.88, w: 138, rot: 3,
    song: "gallan goodiyaan",
    audio: ["audio/nov","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0a/b1/65/0ab165c2-5461-139b-3361-43d39f4f7f77/mzaf_13810064433892693288.plus.aac.p.m4a"] },
  { id: "nov2", month: "november", caption: "bhai dooj 🌸", src: "images/nov-bhaidooj.jpg", x: 0.197, y: 0.89, w: 138, rot: -2,
    song: "sawaar loon",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/bb/e7/34/bbe73483-33c7-ff28-1656-14b9ae1962bd/mzaf_5078469326229541507.plus.aac.p.m4a"] },
  { id: "nov3", month: "november", caption: "city walks in maroon 🍁", src: "images/nov-citywalk.jpg", x: 0.062, y: 0.7, w: 104, rot: 3,
    song: "red (taylor's version)",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/71/24/ac/7124acb5-5154-2f40-44cc-7cd53003fb08/mzaf_153836703705843645.plus.aac.p.m4a"] },
  { id: "dec", month: "december", caption: "doomsday 🎬", src: "images/dec-doomsday.jpg", x: 0.205, y: 0.635, w: 135, rot: -3,
    song: "back in black",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/08/2e/ac/082eac8c-1d0e-f72f-7b37-b8e037ff1579/mzaf_7587164327744022409.plus.aac.p.m4a"] },
  { id: "dec2", month: "december", caption: "meetup 👯‍♀️", src: "images/dec-meetup.jpg", x: 0.08, y: 0.4, w: 138, rot: 3,
    song: "count on me",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/00/a3/2e/00a32e4f-5dfe-8763-d2b0-e6b470b217ed/mzaf_13301956990081575884.plus.aac.p.m4a"] },
  { id: "dec3", month: "december", caption: "birthday girl 🎂", src: "images/dec-birthday.jpg", x: 0.21, y: 0.395, w: 108, rot: -3,
    song: "love you zindagi",
    audio: ["https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/b4/43/4c/b4434c7b-12f4-5687-a07e-059350c556bc/mzaf_13559432529356995581.plus.aac.p.m4a"] },
];
