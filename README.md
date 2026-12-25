# Needle Live — Kinetic Lyrics & Ambient Now-Playing Visualizer

[![Live App](https://img.shields.io/badge/Live%20Web%20Preview-needle--lyrics--1.vercel.app-f43f5e?style=for-the-badge&logo=vercel&logoColor=white)](https://needle-lyrics-1.vercel.app)

> **Live Web Preview:** [https://needle-lyrics-1.vercel.app](https://needle-lyrics-1.vercel.app)
> **GitHub Repo:** [https://github.com/rijuljain111/needle-lyrics-1](https://github.com/rijuljain111/needle-lyrics-1)

Zero-dependency, zero-API-key kinetic lyrics & ambient album-art visualizer inspired by the **Needle** macOS app (`needlemacb`).

- **Local Windows Mode:** Automatically detects whatever is playing in **Spotify Free**, **JioSaavn** (Chrome/Edge), **YouTube Music**, **Apple Music**, or **VLC** using Windows' built-in **SMTC (System Media Transport Controls)** — zero Spotify Premium, zero OAuth, zero API keys.
- **Web / Vercel Mode:** Runs smoothly in any browser as a **Search & Preview** visualizer powered by Vercel Serverless Functions (`/api/lyrics`, `/api/artwork`, `/api/search`) using free keyless **LRCLIB** synced lyrics and **iTunes 600×600 album art**. *(Note: cloud browsers cannot read local Windows SMTC controls, so automatic JioSaavn/Spotify Free sync requires running locally on Windows.)*

---

## Theory & Visual Architecture

### 1. Dual-Mode Playback Architecture
- **Windows SMTC Bridge (`bridge/smtc-watcher.ps1`):** Spawned by `server.mjs`, queries `GlobalSystemMediaTransportControlsSessionManager` every `350 ms`, prefers any actively `Playing` session, reads metadata + Base64 cover thumbnails only on track change, and routes mini-player Play/Pause/Prev/Next/Seek commands back to the active player over stdin. Updates push instantaneously to the browser via Server-Sent Events (`/api/events`).
- **60 FPS Client Interpolation:** Between SMTC ticks, the frontend interpolates playback position continuously (`requestAnimationFrame`) so progress bars and lyric pacing glide smoothly.
- **Zero-Key Lyrics & HD Cover Art (`lib/musicApi.mjs`):**
  - Parses `[mm:ss.xx]` **LRCLIB** synced `.lrc` lines (plus inline `<mm:ss.xx>` enhanced word timestamps when available), falling back to evenly spaced plain lyrics when unsynced.
  - Fetches **600×600 cover art** from the iTunes Search API when browser thumbnails are missing or in Web Preview mode.
  - Shared directly by both local `server.mjs` and Vercel Functions (`api/lyrics.js`, `api/artwork.js`, `api/search.js`).

### 2. Ambient Background Palette Extraction
When cover art loads, an offscreen `48×48` `<canvas>` samples pixels, skips near-black/near-white noise (`Y < 22` or `Y > 238`), scores quantized RGB buckets weighted by saturation (`0.4 + 2.2 × sat`), and selects 3 visually distinct colors (`ΔRGB > 70`) driving a cross-fading multi-radial CSS wash, paired with:
- A blurred, enlarged, low-contrast **portrait backdrop** (`mix-blend-mode: screen`).
- A HiDPI `<canvas>` animating drifting **smoke/mist plumes** and faint **radial particle speed lines** bursting outward on each active lyric hit.

### 3. Kinetic Typography & Keyword Icons
- **Cluster Windowing:** Displays a tight focused cluster (`≤ 6` words) around the active word so lines stay clean and readable.
- **Weighted Word Cadence:** When a track only provides line-level `.lrc` timestamps, line duration is apportioned across tokens weighted by character length, content-word boost (`1.18×` outside stopwords), and icon-word boost (`1.2×`).
- **Motion Blur Entrance:** Active words scale up (`clamp(46px, 8.6vw, 114px)`) with a blur-to-sharp radial zoom (`blur(11px) → 0`).
- **Inline Monochrome Icons:** Crisp inline SVG icons match English and Romanized Hindi keywords (`won`, `home`/`ghar`, `dress`, `heart`/`pyaar`/`dil`, `fire`/`aag`, `night`/`raat`, `star`/`khwaab`, `time`/`waqt`, `crown`, `call`/`baat`, `rain`/`baarish`, `music`/`gaana`, `karma`, `world`/`duniya`, `eyes`/`nazar`).

---

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause |
| `L` (or `Aa`) | Toggle Mini-Player ↔ Kinetic Lyrics |
| `F` | Fullscreen |
| `B` | Toggle glowing white perimeter border |
| `/` | Search & preview any song |
| `S` | Start Charlie Puth — *Attention* demo preview |
| `←` / `→` | Previous / Next track |

---

## Run Locally (Windows Live Spotify Desktop / JioSaavn Sync)

- **Manual launch only:** Double-click **`Needle Lyrics`** on your Desktop (or **`Open-Needle-Window.bat`**). It starts the local watcher silently and opens a borderless Chrome/Edge app window (`--app=http://127.0.0.1:4720`).
- **Auto-closes cleanly:** Does **not** run at Windows startup and will **not** reopen on its own. Once you close the Needle window, the background server and SMTC watcher shut themselves down automatically after 30 seconds.
- **Stop immediately:** Double-click **`Stop-Needle.bat`**.
- **Optional opt-in flags:** Pass `--auto-open` (or `AUTO_OPEN_ON_PLAY=1`) to re-enable auto-open on music play, or `--keep-alive` to keep the server running after closing the window.

**Environment Variables:** None required. Zero API keys, zero `node_modules`.

---

## Author

Built for **Rijul Jain** · Computer Science & Bioscience, Uka Tarsadia University, Bardoli  
Portfolio: [https://rijul-jain.vercel.app](https://rijul-jain.vercel.app)
