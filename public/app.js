(() => {
  const $ = (id) => document.getElementById(id);

  // DOM refs
  const bgGradient = $("bgGradient");
  const bgPortrait = $("bgPortrait");
  const canvas = $("atmosphereCanvas");
  const ctx = canvas.getContext("2d");

  const statusDot = $("statusDot");
  const statusText = $("statusText");
  const clockDate = $("clockDate");
  const clockTime = $("clockTime");

  const coverArtLarge = $("coverArtLarge");
  const coverArtMini = $("coverArtMini");
  const coverPlaceholder = $("coverPlaceholder");
  const miniArtBadge = $("miniArtBadge");

  const trackTitle = $("trackTitle");
  const trackArtist = $("trackArtist");
  const timeElapsed = $("timeElapsed");
  const timeDuration = $("timeDuration");
  const progressBar = $("progressBar");
  const progressFill = $("progressFill");
  const playIcon = $("playIcon");
  const pauseIcon = $("pauseIcon");

  const lyricPrev = $("lyricPrev");
  const lyricCluster = $("lyricCluster");
  const lyricNext = $("lyricNext");

  const idleDemoBtn = $("idleDemoBtn");
  const searchModal = $("searchModal");
  const searchInput = $("searchInput");
  const searchResults = $("searchResults");

  // App state
  const isLocalHost =
    location.hostname === "127.0.0.1" || location.hostname === "localhost";
  let mode = "player"; // "player" | "lyrics"
  let liveState = null;
  let sseFailures = 0;
  let previewTrack = null; // { title, artist, album, durationMs, positionMs, playing, lastTick }
  let currentTrackKey = "";
  let currentArtworkUrl = null;
  let currentLyrics = { lines: [], mode: "none", instrumental: false };
  let activeLineIdx = -1;
  let activeWordIdx = -1;
  let radialBurst = 0;

  // Monochrome crisp inline SVG keyword icons (matching reel style)
  const ICONS = {
    trophy: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18 3h-2V2H8v1H6a2 2 0 0 0-2 2v2a4 4 0 0 0 3.4 3.95A5 5 0 0 0 11 14.9V18H8v2h8v-2h-3v-3.1a5 5 0 0 0 3.6-3.95A4 4 0 0 0 20 7V5a2 2 0 0 0-2-2zM6 7V5h2v3.8A2 2 0 0 1 6 7zm12 0a2 2 0 0 1-2 1.8V5h2v2z"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l9 8h-3v10h-5v-6h-2v6H6V11H3l9-8z"/></svg>',
    shirt: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 3l5 3-2 4-3-1.5V21H8V8.5L5 10 3 6l5-3a4 4 0 0 0 8 0z"/></svg>',
    heart: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>',
    flame: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13.5 2c.6 3.5-1.3 5.2-2.8 6.8-1.4 1.5-2.7 3-2.7 5.7A4.5 4.5 0 0 0 12.5 19c2.7 0 5-2 5-5.3 0-2.6-1.3-4.6-2.2-6-.1 1.4-.6 2.5-1.4 3.2.1-2.5.4-5.7-.4-8.9zM12 22a7.5 7.5 0 0 1-7.5-7.5c0-3.3 1.7-5.5 3.4-7.4 1.3-1.4 2.6-2.9 2.6-5.1 4.1 1.9 7.5 6.4 7.5 12.5A7.5 7.5 0 0 1 12 22z"/></svg>',
    moon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.9 6.3L22 9.2l-5 4.9 1.2 6.9L12 17.7 5.8 21 7 14.1 2 9.2l7.1-.9L12 2z"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>',
    crown: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 18h18v2H3v-2zm0-2l2-9 5 4 2-6 2 6 5-4 2 9H3z"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.6a1 1 0 0 1-.25 1l-2.22 2.2z"/></svg>',
    rain: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3s6 6.8 6 11a6 6 0 1 1-12 0c0-4.2 6-11 6-11z"/></svg>',
    music: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/></svg>',
    zap: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>',
    globe: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>',
    eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
  };

  const WORD_ICON_RULES = [
    [/^(won|win|wins|winner|trophy|gold|champion|victory|jeeta)$/i, ICONS.trophy],
    [/^(home|house|door|room|ghar)$/i, ICONS.home],
    [/^(dress|shirt|jacket|coat|clothes|outfit|wear)$/i, ICONS.shirt],
    [/^(love|loved|loving|heart|hearts|babe|baby|pyaar|pyar|dil|ishq)$/i, ICONS.heart],
    [/^(fire|burn|burning|hot|flame|lit|aag)$/i, ICONS.flame],
    [/^(night|nights|midnight|moon|dark|tonight|raat|chand|chaand)$/i, ICONS.moon],
    [/^(star|stars|sky|heaven|shine|dream|dreams|taare|khwaab)$/i, ICONS.star],
    [/^(time|clock|wait|waiting|hour|hours|minute|waqt)$/i, ICONS.clock],
    [/^(king|queen|crown|royal|throne|boss|raja|rani)$/i, ICONS.crown],
    [/^(call|calling|phone|ring|text|talk|baat)$/i, ICONS.phone],
    [/^(rain|raining|cry|crying|tears|tear|baarish|aansu)$/i, ICONS.rain],
    [/^(song|music|sing|dance|dancing|beat|melody|gaana)$/i, ICONS.music],
    [/^(karma|thunder|shock|electric|flash|energy|lightning)$/i, ICONS.zap],
    [/^(world|earth|planet|everywhere|duniya)$/i, ICONS.globe],
    [/^(eye|eyes|look|looking|see|watch|aankhein|nazar)$/i, ICONS.eye],
  ];

  const STOP_WORDS = new Set([
    "a", "an", "the", "is", "are", "was", "were", "be", "to", "of", "in", "on", "at",
    "for", "and", "or", "but", "if", "so", "by", "as", "it", "i", "me", "my", "you",
    "your", "we", "our", "they", "them", "that", "this", "just", "with", "from", "all",
    "not", "no", "up", "out", "can", "will", "do", "did", "had", "has", "have", "get",
  ]);

  function findIcon(word) {
    const clean = word.replace(/[^a-zA-Z0-9]/g, "");
    if (!clean) return null;
    for (const [re, svg] of WORD_ICON_RULES) {
      if (re.test(clean)) return svg;
    }
    return null;
  }

  function formatTime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, "0")}`;
  }

  function updateClock() {
    const now = new Date();
    const weekday = now.toLocaleDateString("en-US", { weekday: "short" });
    const day = now.getDate();
    const month = now.toLocaleDateString("en-US", { month: "short" });
    clockDate.textContent = `${weekday} ${day} ${month}`;
    clockTime.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }
  updateClock();
  setInterval(updateClock, 10_000);

  // Extract 3 vibrant ambient colors from album art
  function extractAmbientPalette(imgEl) {
    try {
      const sample = document.createElement("canvas");
      sample.width = 48;
      sample.height = 48;
      const sctx = sample.getContext("2d", { willReadFrequently: true });
      sctx.drawImage(imgEl, 0, 0, 48, 48);
      const data = sctx.getImageData(0, 0, 48, 48).data;

      const buckets = new Map();
      for (let i = 0; i < data.length; i += 16) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const max = Math.max(r, g, b);
        const min = Math.min(r, g, b);
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum < 22 || lum > 238) continue;
        const sat = max === 0 ? 0 : (max - min) / max;
        const qr = Math.round(r / 32) * 32;
        const qg = Math.round(g / 32) * 32;
        const qb = Math.round(b / 32) * 32;
        const key = `${qr},${qg},${qb}`;
        const prev = buckets.get(key) || { score: 0, r: 0, g: 0, b: 0, count: 0 };
        prev.score += 0.4 + sat * 2.2;
        prev.r += r;
        prev.g += g;
        prev.b += b;
        prev.count += 1;
        buckets.set(key, prev);
      }

      const sorted = Array.from(buckets.values())
        .map((v) => ({
          score: v.score,
          r: Math.round(v.r / v.count),
          g: Math.round(v.g / v.count),
          b: Math.round(v.b / v.count),
        }))
        .sort((a, b) => b.score - a.score);

      const pickDistinct = (list, count) => {
        const chosen = [];
        for (const c of list) {
          const far = chosen.every(
            (p) => Math.hypot(p.r - c.r, p.g - c.g, p.b - c.b) > 70
          );
          if (far || chosen.length === 0) chosen.push(c);
          if (chosen.length >= count) break;
        }
        return chosen;
      };

      const picks = pickDistinct(sorted, 3);
      if (picks.length === 0) return;
      const toCss = (c, mult = 0.72) =>
        `rgb(${Math.round(c.r * mult)}, ${Math.round(c.g * mult)}, ${Math.round(c.b * mult)})`;
      const root = document.documentElement.style;
      root.setProperty("--c1", toCss(picks[0], 0.85));
      root.setProperty("--c2", toCss(picks[1] || picks[0], 0.72));
      root.setProperty("--c3", toCss(picks[2] || picks[0], 0.25));
    } catch {
      // Cross-origin tainted canvas fallback keeps existing rich palette
    }
  }

  function applyArtwork(url) {
    if (!url) {
      currentArtworkUrl = null;
      coverArtLarge.classList.add("hidden");
      coverPlaceholder.classList.remove("hidden");
      miniArtBadge.classList.add("hidden");
      bgPortrait.classList.remove("visible");
      return;
    }
    if (url === currentArtworkUrl) return;
    currentArtworkUrl = url;

    const loader = new Image();
    loader.crossOrigin = "anonymous";
    loader.onload = () => {
      if (currentArtworkUrl !== url) return;
      coverArtLarge.src = url;
      coverArtMini.src = url;
      coverArtLarge.classList.remove("hidden");
      coverPlaceholder.classList.add("hidden");
      miniArtBadge.classList.remove("hidden");
      bgPortrait.style.backgroundImage = `url("${url}")`;
      bgPortrait.classList.add("visible");
      extractAmbientPalette(loader);
    };
    loader.onerror = () => {
      if (currentArtworkUrl !== url) return;
      coverArtLarge.src = url;
      coverArtMini.src = url;
      coverArtLarge.classList.remove("hidden");
      coverPlaceholder.classList.add("hidden");
      miniArtBadge.classList.remove("hidden");
      bgPortrait.style.backgroundImage = `url("${url}")`;
      bgPortrait.classList.add("visible");
    };
    loader.src = url;
  }

  function setMode(nextMode) {
    mode = nextMode;
    document.body.classList.toggle("mode-lyrics", mode === "lyrics");
    document.body.classList.toggle("mode-player", mode !== "lyrics");
  }

  function toggleMode() {
    setMode(mode === "lyrics" ? "player" : "lyrics");
  }

  // Determine active track source (live SMTC wins over preview when playing)
  function getActivePlayback() {
    const livePlaying = liveState && liveState.hasActiveSession && liveState.status === "Playing";
    if (livePlaying || (!previewTrack && liveState && liveState.hasActiveSession)) {
      const elapsedSinceUpdate =
        liveState.status === "Playing" ? Math.max(0, Date.now() - liveState.updatedAtMs) : 0;
      const posMs = Math.min(
        liveState.durationMs || 999_999_999,
        liveState.positionMs + elapsedSinceUpdate
      );
      return {
        isLive: true,
        source: liveState.source || "Media",
        title: liveState.title,
        artist: liveState.artist,
        album: liveState.album,
        playing: liveState.status === "Playing",
        positionMs: posMs,
        durationMs: liveState.durationMs || currentLyrics.durationMs || 210_000,
        artworkDataUrl: liveState.artworkDataUrl,
      };
    }

    if (previewTrack) {
      return {
        isLive: false,
        source: "Preview",
        title: previewTrack.title,
        artist: previewTrack.artist,
        album: previewTrack.album || "",
        playing: previewTrack.playing,
        positionMs: previewTrack.positionMs,
        durationMs: previewTrack.durationMs || currentLyrics.durationMs || 210_000,
        artworkDataUrl: previewTrack.artworkUrl || null,
      };
    }

    return null;
  }

  async function loadTrackMetadata(active) {
    const key = `${active.title.toLowerCase()}|${active.artist.toLowerCase()}`;
    if (key === currentTrackKey) return;
    currentTrackKey = key;
    activeLineIdx = -1;
    activeWordIdx = -1;
    currentLyrics = { lines: [], mode: "none", instrumental: false };
    renderIdleLyric(`Loading lyrics for ${active.title}…`);

    const durSec = active.durationMs > 0 ? Math.round(active.durationMs / 1000) : 0;
    const lyricsPromise = fetch(
      `/api/lyrics?title=${encodeURIComponent(active.title)}&artist=${encodeURIComponent(active.artist)}&album=${encodeURIComponent(active.album || "")}&duration=${durSec}`
    )
      .then((r) => r.json())
      .catch(() => null);

    // Prefer HD iTunes artwork when missing or when using Preview mode
    const artPromise = !active.artworkDataUrl || !active.isLive
      ? fetch(
          `/api/artwork?title=${encodeURIComponent(active.title)}&artist=${encodeURIComponent(active.artist)}`
        )
          .then((r) => r.json())
          .catch(() => null)
      : Promise.resolve(null);

    if (active.artworkDataUrl && active.isLive) {
      applyArtwork(active.artworkDataUrl);
    }

    const [lyricsData, artData] = await Promise.all([lyricsPromise, artPromise]);
    if (currentTrackKey !== key) return;

    if (artData?.artworkUrl) {
      applyArtwork(artData.artworkUrl);
      if (previewTrack && !active.isLive) {
        previewTrack.artworkUrl = artData.artworkUrl;
        if (artData.durationMs > 0) previewTrack.durationMs = artData.durationMs;
      }
    } else if (active.artworkDataUrl) {
      applyArtwork(active.artworkDataUrl);
    }

    if (lyricsData) {
      currentLyrics = lyricsData;
      if (previewTrack && !active.isLive && lyricsData.durationMs > 0) {
        previewTrack.durationMs = lyricsData.durationMs;
      }
      if (!lyricsData.found) {
        renderIdleLyric(
          lyricsData.instrumental
            ? "♪ Instrumental Track"
            : `${active.title}`
        );
      }
    }
  }

  function renderIdleLyric(msg) {
    lyricPrev.textContent = "";
    lyricNext.textContent = "";
    lyricCluster.innerHTML = `<div class="lyric-idle"></div>`;
    lyricCluster.firstChild.textContent = msg;
  }

  function computeWordIndex(line, lineStart, lineEnd, posMs) {
    if (Array.isArray(line.words) && line.words.length > 0) {
      let idx = 0;
      for (let i = 0; i < line.words.length; i++) {
        if (posMs >= line.words[i].timeMs) idx = i;
      }
      return idx;
    }
    const tokens = line.text.split(/\s+/).filter(Boolean);
    if (tokens.length <= 1) return 0;
    const span = Math.max(900, Math.min(7500, lineEnd - lineStart));
    const weights = tokens.map((t) => {
      const clean = t.replace(/[^a-zA-Z0-9]/g, "");
      let w = Math.max(2, clean.length);
      if (!STOP_WORDS.has(clean.toLowerCase())) w *= 1.18;
      if (findIcon(t)) w *= 1.2;
      return w;
    });
    const totalW = weights.reduce((a, b) => a + b, 0);
    const elapsed = Math.max(0, posMs - lineStart);
    const ratio = Math.min(0.999, elapsed / span);
    let target = ratio * totalW;
    for (let i = 0; i < weights.length; i++) {
      target -= weights[i];
      if (target <= 0) return i;
    }
    return tokens.length - 1;
  }

  function renderLyricCluster(lineIdx, wordIdx) {
    const lines = currentLyrics.lines;
    const prev = lineIdx > 0 ? lines[lineIdx - 1].text : "";
    const next = lineIdx + 1 < lines.length ? lines[lineIdx + 1].text : "";
    const curr = lines[lineIdx];
    const tokens = curr.text.split(/\s+/).filter(Boolean);

    lyricPrev.textContent = prev;
    lyricNext.textContent = next;

    // Show a focused tight cluster around active word (max 6 words for clean 2-row reel framing)
    const start = Math.max(0, Math.min(wordIdx - 2, Math.max(0, tokens.length - 6)));
    const end = Math.min(tokens.length, start + 6);

    const frag = document.createDocumentFragment();
    for (let i = start; i < end; i++) {
      const raw = tokens[i];
      const clean = raw.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
      const span = document.createElement("span");
      span.className = "word-token";
      const iconSvg = findIcon(raw);
      const isHero = !STOP_WORDS.has(clean) && (clean.length >= 4 || Boolean(iconSvg));

      if (i === wordIdx) {
        span.classList.add("active");
        if (isHero) span.classList.add("hero");
      } else if (i < wordIdx) {
        span.classList.add("spoken");
      } else {
        span.classList.add("context");
      }

      const txt = document.createTextNode(raw);
      span.appendChild(txt);

      if (iconSvg) {
        const iconWrap = document.createElement("span");
        iconWrap.className = "lyric-icon";
        iconWrap.innerHTML = iconSvg;
        span.appendChild(iconWrap);
      }

      frag.appendChild(span);
    }

    lyricCluster.innerHTML = "";
    lyricCluster.appendChild(frag);
    radialBurst = Math.min(1, radialBurst + 0.65);
  }

  // ============ ATMOSPHERE CANVAS (MIST + RADIAL STREAKS) ============
  const wisps = Array.from({ length: 14 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    r: 0.14 + Math.random() * 0.22,
    vx: (Math.random() - 0.5) * 0.012,
    vy: -0.004 - Math.random() * 0.008,
    alpha: 0.03 + Math.random() * 0.04,
    phase: i * 1.3,
  }));

  const rays = Array.from({ length: 34 }, (_, i) => ({
    angle: (i / 34) * Math.PI * 2 + Math.random() * 0.08,
    len: 0.25 + Math.random() * 0.45,
    offset: Math.random() * 0.4,
    speed: 0.18 + Math.random() * 0.35,
  }));

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  let lastFrameTime = performance.now();
  function drawAtmosphere(dt, playing) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    // Drifting smoke / mist plumes
    const motion = playing ? 1 : 0.35;
    for (const p of wisps) {
      p.x = (p.x + p.vx * dt * motion + 1.2) % 1.2 - 0.1;
      p.y = (p.y + p.vy * dt * motion + 1.2) % 1.2 - 0.1;
      const cx = p.x * w;
      const cy = p.y * h;
      const rad = p.r * Math.max(w, h);
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
      grad.addColorStop(0, `rgba(255, 255, 255, ${p.alpha * (0.75 + radialBurst * 0.6)})`);
      grad.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }

    // Subtle radial speed streaks bursting outward on lyric hits
    if (radialBurst > 0.02 && mode === "lyrics") {
      const cx = w * 0.5;
      const cy = h * 0.52;
      const maxR = Math.hypot(w, h) * 0.55;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 255, 255, ${radialBurst * 0.18})`;
      ctx.lineWidth = 1.25;
      for (const ray of rays) {
        const start = ((ray.offset + (1 - radialBurst) * 0.45) % 0.85) * maxR;
        const end = start + ray.len * maxR * (0.35 + radialBurst * 0.4);
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(ray.angle) * start, cy + Math.sin(ray.angle) * start);
        ctx.lineTo(cx + Math.cos(ray.angle) * end, cy + Math.sin(ray.angle) * end);
        ctx.stroke();
      }
      ctx.restore();
    }
    radialBurst = Math.max(0, radialBurst - dt * 1.45);
  }

  // ============ MAIN 60 FPS LOOP ============
  function tick(now) {
    const dt = Math.min(0.1, (now - lastFrameTime) / 1000);
    lastFrameTime = now;

    if (previewTrack && previewTrack.playing) {
      previewTrack.positionMs += dt * 1000;
      if (previewTrack.positionMs >= (previewTrack.durationMs || 210_000)) {
        previewTrack.positionMs = 0;
      }
    }

    const active = getActivePlayback();
    if (active) {
      idleDemoBtn.classList.add("hidden");
      statusDot.className = `status-dot ${active.isLive ? "live" : "preview"}`;
      statusText.textContent = active.isLive
        ? `Live · ${active.source}${active.playing ? "" : " (Paused)"}`
        : `Preview · LRCLIB${active.playing ? "" : " (Paused)"}`;

      trackTitle.textContent = active.title || "Untitled";
      trackArtist.textContent = active.artist || active.source;
      timeElapsed.textContent = formatTime(active.positionMs);
      timeDuration.textContent = formatTime(active.durationMs);
      const pct = active.durationMs > 0 ? Math.min(100, (active.positionMs / active.durationMs) * 100) : 0;
      progressFill.style.width = `${pct}%`;

      playIcon.classList.toggle("hidden", active.playing);
      pauseIcon.classList.toggle("hidden", !active.playing);

      loadTrackMetadata(active);

      if (currentLyrics.found && currentLyrics.lines.length > 0) {
        let idx = -1;
        for (let i = 0; i < currentLyrics.lines.length; i++) {
          if (active.positionMs + 120 >= currentLyrics.lines[i].timeMs) {
            idx = i;
          } else {
            break;
          }
        }
        if (idx === -1) idx = 0;
        const line = currentLyrics.lines[idx];
        const nextLineMs =
          idx + 1 < currentLyrics.lines.length
            ? currentLyrics.lines[idx + 1].timeMs
            : Math.max(line.timeMs + 4000, active.durationMs);
        const wordIdx = computeWordIndex(line, line.timeMs, nextLineMs, active.positionMs + 120);

        if (idx !== activeLineIdx || wordIdx !== activeWordIdx) {
          activeLineIdx = idx;
          activeWordIdx = wordIdx;
          renderLyricCluster(idx, wordIdx);
        }
      }

      drawAtmosphere(dt, active.playing);
    } else {
      idleDemoBtn.classList.remove("hidden");
      statusDot.className = "status-dot";
      statusText.textContent = !isLocalHost
        ? "Web Preview · Search or click Demo below"
        : liveState && liveState.bridgeOnline
          ? "Listening for Spotify / JioSaavn…"
          : "Connecting to Windows media…";
      drawAtmosphere(dt, false);
    }

    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  // ============ SSE LIVE BRIDGE (Local Windows SMTC only) ============
  function connectEvents() {
    if (!isLocalHost) return;
    const es = new EventSource("/api/events");
    es.onopen = () => {
      sseFailures = 0;
    };
    es.onmessage = (ev) => {
      try {
        const next = JSON.parse(ev.data);
        const hadLivePlaying = liveState && liveState.hasActiveSession && liveState.status === "Playing";
        liveState = next;
        if (next.hasActiveSession && next.status === "Playing" && previewTrack) {
          previewTrack = null;
        }
        if (next.hasActiveSession && next.artworkDataUrl && !hadLivePlaying && next.status === "Playing") {
          applyArtwork(next.artworkDataUrl);
        }
      } catch {
        // ignore parse noise
      }
    };
    es.onerror = () => {
      es.close();
      sseFailures += 1;
      if (sseFailures < 3) {
        setTimeout(connectEvents, 2000);
      }
    };
  }
  connectEvents();

  // ============ CONTROLS ============
  async function sendControl(action, extra = {}) {
    const active = getActivePlayback();
    if (!active) return;
    if (!active.isLive && previewTrack) {
      if (action === "toggle") previewTrack.playing = !previewTrack.playing;
      if (action === "seek" && Number.isFinite(extra.positionMs)) {
        previewTrack.positionMs = extra.positionMs;
      }
      if (action === "prev" || action === "next") previewTrack.positionMs = 0;
      return;
    }
    await fetch("/api/control", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...extra }),
    }).catch(() => {});
  }

  function startPreview(track) {
    previewTrack = {
      title: track.trackName || track.title,
      artist: track.artistName || track.artist || "",
      album: track.albumName || track.album || "",
      durationMs: Math.round((track.durationSec || 210) * 1000),
      positionMs: 0,
      playing: true,
      artworkUrl: null,
    };
    currentTrackKey = "";
    setMode("lyrics");
  }

  function startAttentionDemo() {
    startPreview({
      trackName: "Attention",
      artistName: "Charlie Puth",
      albumName: "Voicenotes",
      durationSec: 211,
    });
  }

  $("aaToggleBtn").addEventListener("click", toggleMode);
  $("modeSwitchInlineBtn").addEventListener("click", toggleMode);
  miniArtBadge.addEventListener("click", () => setMode("player"));
  $("playPauseBtn").addEventListener("click", () => sendControl("toggle"));
  $("prevBtn").addEventListener("click", () => sendControl("prev"));
  $("nextBtn").addEventListener("click", () => sendControl("next"));
  $("demoAttentionBtn").addEventListener("click", startAttentionDemo);
  idleDemoBtn.addEventListener("click", startAttentionDemo);

  progressBar.addEventListener("click", (e) => {
    const active = getActivePlayback();
    if (!active || !active.durationMs) return;
    const rect = progressBar.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    sendControl("seek", { positionMs: Math.round(ratio * active.durationMs) });
  });

  $("borderToggleBtn").addEventListener("click", () => {
    document.body.classList.toggle("border-on");
  });

  $("fullscreenBtn").addEventListener("click", () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  // Search modal
  function openSearch() {
    searchModal.classList.remove("hidden");
    setTimeout(() => searchInput.focus(), 40);
  }
  function closeSearch() {
    searchModal.classList.add("hidden");
  }
  $("searchOpenBtn").addEventListener("click", openSearch);
  $("searchCloseBtn").addEventListener("click", closeSearch);
  searchModal.addEventListener("click", (e) => {
    if (e.target === searchModal) closeSearch();
  });

  $("searchForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const q = searchInput.value.trim();
    if (!q) return;
    searchResults.innerHTML = `<div class="search-note">Searching synced lyrics…</div>`;
    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const data = await res.json();
      const items = data.results || [];
      if (items.length === 0) {
        searchResults.innerHTML = `<div class="search-note">No lyrics found. Try a shorter song name + artist.</div>`;
        return;
      }
      searchResults.innerHTML = "";
      for (const item of items) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "search-item";
        btn.innerHTML = `
          <div>
            <div class="search-item-title"></div>
            <div class="search-item-sub"></div>
          </div>
          ${item.hasSynced ? '<span class="sync-badge">Synced</span>' : ""}
        `;
        btn.querySelector(".search-item-title").textContent = item.trackName;
        btn.querySelector(".search-item-sub").textContent =
          [item.artistName, item.albumName].filter(Boolean).join(" • ") || "LRCLIB";
        btn.addEventListener("click", () => {
          closeSearch();
          startPreview(item);
        });
        searchResults.appendChild(btn);
      }
    } catch {
      searchResults.innerHTML = `<div class="search-note">Search failed — check internet connection.</div>`;
    }
  });

  // Keyboard shortcuts
  window.addEventListener("keydown", (e) => {
    if (document.activeElement === searchInput) {
      if (e.key === "Escape") closeSearch();
      return;
    }
    if (e.key === " ") {
      e.preventDefault();
      sendControl("toggle");
    } else if (e.key.toLowerCase() === "l") {
      toggleMode();
    } else if (e.key.toLowerCase() === "f") {
      $("fullscreenBtn").click();
    } else if (e.key.toLowerCase() === "b") {
      document.body.classList.toggle("border-on");
    } else if (e.key === "/") {
      e.preventDefault();
      openSearch();
    } else if (e.key === "ArrowRight") {
      sendControl("next");
    } else if (e.key === "ArrowLeft") {
      sendControl("prev");
    } else if (e.key.toLowerCase() === "s") {
      startAttentionDemo();
    } else if (e.key === "Escape") {
      closeSearch();
    }
  });

  // Auto-hide cursor & chrome after 3s of stillness
  let idleTimer = null;
  function wakeChrome() {
    document.body.classList.remove("idle-cursor");
    clearTimeout(idleTimer);
    idleTimer = setTimeout(() => {
      if (searchModal.classList.contains("hidden") && mode === "lyrics") {
        document.body.classList.add("idle-cursor");
      }
    }, 3000);
  }
  window.addEventListener("mousemove", wakeChrome);
  window.addEventListener("mousedown", wakeChrome);
  window.addEventListener("keydown", wakeChrome);
})();
