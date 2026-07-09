# AADeelings — scroll-cinematic site

Dark, editorial, scroll-driven one-pager wbesite for AADeelings,
powered by three Higgsfield Seedance 2.0 clips (1080p, 16:9).

## Run it

```bash
cd aadeelings
python3 -m http.server 8000
# open http://localhost:8000
```

The site works immediately: the three cinema sections scrub the hosted
Higgsfield renders directly with scroll position.

## Upgrade to frame-sequence scrubbing (recommended)

Image sequences scrub far more smoothly than seeking a video. On your
machine (needs `ffmpeg` + `curl`):

```bash
./scripts/slice_frames.sh hero     "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_091523_b7b557c3-3950-492f-934b-aae9f52627e9.mp4"
./scripts/slice_frames.sh monolith "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_091540_2631b522-903b-4156-a58b-a2bcda145c06.mp4"
./scripts/slice_frames.sh prism    "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_092944_9e83ed7b-7c49-447e-b4cf-c03258c21720.mp4"
```

Each run downloads the mp4 into `assets/video/`, slices 72 frames into
`assets/frames/<name>/frame_0001.jpg …`, and replaces the section poster
art with real film stills. Reload the page — `js/main.js` auto-detects the
frames and switches from video-seek to canvas frame scrubbing.

## Structure

- `index.html` — six numbered sections (Works / Services / Process / Why / Words / Contact), three pinned cinema sections, preloader, marquees, FAQ, footer
- `css/style.css` — ink `#0A0B0D` / bone / bronze `#C98A4B` token system, Fraunces + Space Grotesk + IBM Plex Mono
- `js/main.js` — `ScrollCinema` class (frame preloading, eased scrub, cover-fit canvas, video fallback), section meters, rail, reveals, preloader, live clock
- `scripts/slice_frames.sh` — clip → 72 frames + posters

Respects `prefers-reduced-motion` (static layout, no scrub) and keeps
keyboard focus visible throughout.
