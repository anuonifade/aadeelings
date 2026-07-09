/* ==========================================================
   AADeelings — scroll cinema + page behaviours
   Frame sequences live at assets/frames/<seq>/frame_%04d.jpg
   Each .cinema section declares data-seq + data-frames.
   ========================================================== */

const prefersReduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* Hosted Higgsfield renders (1080p). Used when local frames aren't sliced yet.
   Run scripts/slice_frames.sh to switch to buttery image-sequence scrubbing. */
const VIDEO_SOURCES = {
  hero:     "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_091523_b7b557c3-3950-492f-934b-aae9f52627e9.mp4",
  prism:    "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_092944_9e83ed7b-7c49-447e-b4cf-c03258c21720.mp4",
  monolith: "https://d8j0ntlcm91z4.cloudfront.net/user_3F0fEk8swED57JVlaXFicrCw8Ge/hf_20260708_091540_2631b522-903b-4156-a58b-a2bcda145c06.mp4",
};

/* ---------- clock ---------- */
function tickClock() {
  const el = document.getElementById("clock");
  if (!el) return;
  const now = new Date();
  el.textContent = now.toLocaleTimeString("en-CA", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "America/Edmonton",
  });
}
tickClock();
setInterval(tickClock, 30000);

/* ---------- scroll cinema ---------- */
class ScrollCinema {
  constructor(section) {
    this.section = section;
    this.seq = section.dataset.seq;
    this.total = parseInt(section.dataset.frames, 10) || 0;
    this.canvas = section.querySelector(".cinema__canvas");
    this.ctx = this.canvas.getContext("2d");
    this.frames = new Array(this.total).fill(null);
    this.loaded = 0;
    this.current = -1;
    this.target = 0;
    this.smooth = 0;
    this.failed = false;

    this.resize();
    addEventListener("resize", () => this.resize());
    this.preload();
  }

  src(i) {
    return `assets/frames/${this.seq}/frame_${String(i + 1).padStart(4, "0")}.jpg`;
  }

  preload() {
    // Load first frame eagerly, rest in background.
    const loadOne = (i) => new Promise((res) => {
      const img = new Image();
      img.onload = () => { this.frames[i] = img; this.loaded++; res(true); };
      img.onerror = () => res(false);
      img.src = this.src(i);
    });

    loadOne(0).then((ok) => {
      if (!ok) { this.fallback(); return; }
      this.draw(0);
      let i = 1;
      const next = () => {
        if (i >= this.total) return;
        loadOne(i++).then(next);
      };
      // 3 parallel lanes
      next(); next(); next();
    });
  }

  fallback() {
    // No frames on disk yet — scrub the source video directly instead.
    this.failed = true;
    const video = document.createElement("video");
    const local = `assets/video/${this.seq}.mp4`;
    video.src = local;
    video.addEventListener("error", () => {
      const remote = VIDEO_SOURCES[this.seq];
      if (remote && video.src !== remote) { video.src = remote; video.load(); }
    }, { once: true });
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.className = "cinema__canvas";
    video.style.objectFit = "cover";
    this.canvas.replaceWith(video);
    this.video = video;
  }

  resize() {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    this.canvas.width = innerWidth * dpr;
    this.canvas.height = innerHeight * dpr;
    if (this.current >= 0) this.draw(this.current, true);
  }

  progress() {
    const rect = this.section.getBoundingClientRect();
    const scrollable = rect.height - innerHeight;
    if (scrollable <= 0) return 0;
    return Math.min(1, Math.max(0, -rect.top / scrollable));
  }

  update() {
    const p = this.progress();
    if (this.video) {
      if (this.video.duration) this.video.currentTime = p * (this.video.duration - 0.05);
      return;
    }
    this.target = p * (this.total - 1);
    // ease toward target for buttery scrub
    this.smooth += (this.target - this.smooth) * (prefersReduced ? 1 : 0.18);
    let idx = Math.round(this.smooth);
    // never show an unloaded frame — walk back to nearest loaded
    while (idx > 0 && !this.frames[idx]) idx--;
    if (idx !== this.current && this.frames[idx]) this.draw(idx);
  }

  draw(idx, force) {
    const img = this.frames[idx];
    if (!img) return;
    this.current = idx;
    const cw = this.canvas.width, ch = this.canvas.height;
    const scale = Math.max(cw / img.width, ch / img.height); // cover
    const w = img.width * scale, h = img.height * scale;
    this.ctx.drawImage(img, (cw - w) / 2, (ch - h) / 2, w, h);
  }
}

const cinemas = [...document.querySelectorAll(".cinema")].map((s) => new ScrollCinema(s));

/* ---------- section meters + rail ---------- */
const sections = [...document.querySelectorAll(".section")];
const railDots = [...document.querySelectorAll(".rail__dot")];

function sectionProgress(el) {
  const r = el.getBoundingClientRect();
  const span = r.height + innerHeight;
  return Math.min(1, Math.max(0, (innerHeight - r.top) / span));
}

function updateMeters() {
  for (const s of sections) {
    const p = sectionProgress(s);
    const bar = s.querySelector(".meter i");
    const val = s.querySelector(".meter-val");
    if (bar) bar.style.width = `${(p * 100).toFixed(0)}%`;
    if (val) val.textContent = `${(p * 100).toFixed(0)}%`;
  }
}

function updateRail() {
  let activeId = "hero";
  const probes = [document.getElementById("hero"), ...sections];
  for (const el of probes) {
    if (!el) continue;
    if (el.getBoundingClientRect().top <= innerHeight * 0.4) activeId = el.id || activeId;
  }
  railDots.forEach((d) => d.classList.toggle("is-active", d.dataset.target === activeId));
}

/* ---------- reveals ---------- */
const revealTargets = document.querySelectorAll(
  ".work, .service, .phase, .reason, .quote, .section__intro, .contact__form, .faq"
);
revealTargets.forEach((el) => el.classList.add("rv"));
const io = new IntersectionObserver(
  (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add("is-in")),
  { threshold: 0.12 }
);
revealTargets.forEach((el) => io.observe(el));

/* ---------- main rAF loop ---------- */
function loop() {
  cinemas.forEach((c) => c.update());
  updateMeters();
  updateRail();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

/* ---------- preloader ---------- */
(function preloader() {
  const loader = document.getElementById("loader");
  const pct = document.getElementById("loaderPct");
  const heroTotal = cinemas.length ? Math.min(24, cinemas[0].total) : 1;
  const start = performance.now();

  function step() {
    const heroLoaded = cinemas.length ? Math.min(cinemas[0].loaded, heroTotal) : 1;
    const byAssets = heroLoaded / heroTotal;
    const byTime = Math.min(1, (performance.now() - start) / 2600);
    const p = Math.max(byAssets, byTime); // never hang on slow assets
    pct.textContent = `${String(Math.round(p * 100)).padStart(3, "0")}%`;
    if (p >= 1) {
      loader.classList.add("is-done");
      setTimeout(() => loader.remove(), 900);
    } else {
      requestAnimationFrame(step);
    }
  }
  requestAnimationFrame(step);
})();

/* ---------- contact button (demo) ---------- */
document.getElementById("sendBrief")?.addEventListener("click", () => {
  document.getElementById("sentNote").hidden = false;
});
