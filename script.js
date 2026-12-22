document.addEventListener("DOMContentLoaded", () => {
  /* ===================================================================
     1. SMOOTH SCROLL (LENIS) + GSAP SCROLLTRIGGER
  =================================================================== */
  const hasGSAP = typeof window.gsap !== "undefined" && typeof window.ScrollTrigger !== "undefined";
  if (hasGSAP) {
    window.gsap.registerPlugin(window.ScrollTrigger);
  }

  let lenis = null;
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!prefersReducedMotion && typeof window.Lenis !== "undefined") {
    lenis = new window.Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.4,
    });

    if (hasGSAP) {
      lenis.on("scroll", window.ScrollTrigger.update);
      window.gsap.ticker.add((time) => lenis.raf(time * 1000));
      window.gsap.ticker.lagSmoothing(0);
    } else {
      const raf = (t) => {
        lenis.raf(t);
        requestAnimationFrame(raf);
      };
      requestAnimationFrame(raf);
    }

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener("click", (e) => {
        const id = anchor.getAttribute("href");
        if (id && id.length > 1) {
          const target = document.querySelector(id);
          if (target) {
            e.preventDefault();
            lenis.scrollTo(target, { offset: -16 });
          }
        }
      });
    });
  }

  /* ===================================================================
     2. SCROLL-LOCKED 128-FRAME HD STUDIO SEQUENCE (16 WEBP SPRITE SHEETS)
        Zero autonomous animation — dead still until the user scrolls!
  =================================================================== */
  const TOTAL_FRAMES = 128;
  const SHEET_COUNT = 16;
  const COLS = 2;
  const ROWS = 4;
  const PER_SHEET = COLS * ROWS; // 8 frames per sheet
  const FRAME_W = 1280;
  const FRAME_H = 720;

  const canvas = document.getElementById("sequenceCanvas");
  const ctx = canvas ? canvas.getContext("2d", { alpha: false }) : null;
  const frameCounter = document.getElementById("frameCounter");
  const loadStatus = document.getElementById("loadStatus");

  const sheets = new Array(SHEET_COUNT).fill(null);
  let posterImg = null;
  let loadedSheets = 0;

  // Frame state: currentFrame eases smoothly toward targetFrame ONLY when scrolling
  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnIndex = -1;
  let rafId = null;

  function resizeCanvas() {
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    lastDrawnIndex = -1; // force redraw
    drawFrame(Math.round(currentFrame));
  }

  function drawImageSmart(img, sx, sy, sw, sh) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // Fill exact Flow studio obsidian backdrop (#0A0B11)
    ctx.fillStyle = "#0A0B11";
    ctx.fillRect(0, 0, vw, vh);

    // Smart studio framing: cover softly on landscape, contain cleanly on narrow screens
    // so the wide diagonal exploded view is NEVER clipped off the sides!
    const imgAspect = sw / sh;
    const viewAspect = vw / vh;
    let dw, dh;
    if (viewAspect > imgAspect) {
      // Wide monitor: match height cleanly (slight upscale 1.04 for full-bleed studio presence)
      dh = vh * 1.02;
      dw = dh * imgAspect;
    } else {
      // Narrower / mobile: fit width with generous presence so exploded hardware stays visible
      dw = vw * 1.06;
      dh = dw / imgAspect;
    }

    const dx = (vw - dw) * 0.5;
    // Slight upward optical offset at Frame 0 so the laptop sits neatly above the bottom hero bar
    const heroLift = Math.max(0, 1 - currentFrame / 28) * (vh * 0.055);
    const dy = (vh - dh) * 0.5 - heroLift;

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh);
  }

  function drawFrame(index) {
    if (!ctx) return;
    const idx = Math.max(0, Math.min(TOTAL_FRAMES - 1, index));
    const sheetIdx = Math.floor(idx / PER_SHEET);
    const localIdx = idx % PER_SHEET;
    const sheet = sheets[sheetIdx];

    if (sheet && sheet.complete && sheet.naturalWidth > 0) {
      const col = localIdx % COLS;
      const row = Math.floor(localIdx / COLS);
      drawImageSmart(sheet, col * FRAME_W, row * FRAME_H, FRAME_W, FRAME_H);
      lastDrawnIndex = idx;
    } else if (posterImg && posterImg.complete && posterImg.naturalWidth > 0) {
      drawImageSmart(posterImg, 0, 0, posterImg.naturalWidth, posterImg.naturalHeight);
    }

    if (frameCounter) {
      frameCounter.textContent = `FRAME ${String(idx + 1).padStart(3, "0")} / ${TOTAL_FRAMES}`;
    }
  }

  function stepAnimation() {
    const diff = targetFrame - currentFrame;
    if (Math.abs(diff) < 0.08) {
      currentFrame = targetFrame;
      const idx = Math.round(currentFrame);
      if (idx !== lastDrawnIndex) drawFrame(idx);
      rafId = null; // Completely idle when scroll stops!
      return;
    }
    currentFrame += diff * 0.16;
    const idx = Math.round(currentFrame);
    if (idx !== lastDrawnIndex) {
      drawFrame(idx);
    }
    rafId = requestAnimationFrame(stepAnimation);
  }

  function requestFrameUpdate(frameFloat) {
    targetFrame = Math.max(0, Math.min(TOTAL_FRAMES - 1, frameFloat));
    if (!rafId) {
      rafId = requestAnimationFrame(stepAnimation);
    }
  }

  // Instant paint poster (frame 1 in < 50ms)
  posterImg = new Image();
  posterImg.decoding = "async";
  posterImg.src = "assets/seq-poster.webp";
  posterImg.onload = () => {
    if (lastDrawnIndex === -1) drawFrame(0);
  };

  // Preload all 16 HD sprite sheets cleanly in order
  for (let i = 0; i < SHEET_COUNT; i++) {
    const img = new Image();
    img.decoding = "async";
    img.src = `assets/seq-${String(i + 1).padStart(2, "0")}.webp`;
    img.onload = () => {
      loadedSheets += 1;
      if (loadStatus) {
        loadStatus.textContent = loadedSheets === SHEET_COUNT
          ? "STUDIO HD"
          : `CARREGANDO ${Math.round((loadedSheets / SHEET_COUNT) * 100)}%`;
      }
      // Redraw if currently viewing a frame inside this newly loaded sheet
      const activeSheet = Math.floor(Math.round(currentFrame) / PER_SHEET);
      if (activeSheet === i) {
        lastDrawnIndex = -1;
        drawFrame(Math.round(currentFrame));
      }
    };
    sheets[i] = img;
  }

  resizeCanvas();
  window.addEventListener("resize", resizeCanvas);

  /* ===================================================================
     3. SCROLL CHOREOGRAPHY (SYNCS FRAMES + OVERLAY BEATS + RAIL)
  =================================================================== */
  const cinemaTrack = document.getElementById("cinema");
  const beatHero = document.getElementById("beatHero");
  const beat1 = document.getElementById("beat1");
  const beat2 = document.getElementById("beat2");
  const beat3 = document.getElementById("beat3");
  const wordLeft = document.getElementById("wordLeft");
  const wordRight = document.getElementById("wordRight");
  const railBtns = document.querySelectorAll(".rail-btn");
  const progressBar = document.getElementById("scrollProgress");
  const navbar = document.getElementById("navbar");
  const waFloat = document.getElementById("waFloat");

  function updateCinemaFromScroll() {
    const scrollY = window.scrollY;
    const docMax = document.documentElement.scrollHeight - window.innerHeight;
    const totalPct = docMax > 0 ? scrollY / docMax : 0;

    if (progressBar) progressBar.style.width = `${totalPct * 100}%`;
    if (navbar) navbar.classList.toggle("scrolled", scrollY > 28);
    if (waFloat) waFloat.classList.toggle("visible", scrollY > 420);

    if (!cinemaTrack) return;
    const rect = cinemaTrack.getBoundingClientRect();
    const scrollable = cinemaTrack.offsetHeight - window.innerHeight;
    const p = scrollable > 0 ? Math.max(0, Math.min(1, -rect.top / scrollable)) : 0;

    // 1:1 scrubbed frame index across 0..127
    requestFrameUpdate(p * (TOTAL_FRAMES - 1));

    // Subtle editorial kinetic word separation (moves ONLY with scroll)
    if (wordLeft && wordRight) {
      const shift = p * 26;
      const wordOpacity = Math.max(0, 1 - p * 2.2);
      wordLeft.style.transform = `translate3d(${-shift}vw, 0, 0)`;
      wordRight.style.transform = `translate3d(${shift}vw, 0, 0)`;
      wordLeft.style.opacity = String(wordOpacity);
      wordRight.style.opacity = String(wordOpacity);
    }

    // Active editorial beat windows
    const isHero = p < 0.14;
    const isBeat1 = p >= 0.22 && p < 0.48;
    const isBeat2 = p >= 0.53 && p < 0.76;
    const isBeat3 = p >= 0.80 && p <= 1.0;

    if (beatHero) beatHero.classList.toggle("active", isHero);
    if (beat1) beat1.classList.toggle("active", isBeat1);
    if (beat2) beat2.classList.toggle("active", isBeat2);
    if (beat3) beat3.classList.toggle("active", isBeat3);

    // Chapter rail indicator
    const activeRailIdx = p < 0.2 ? 0 : p < 0.5 ? 1 : p < 0.78 ? 2 : 3;
    railBtns.forEach((btn, idx) => btn.classList.toggle("active", idx === activeRailIdx));
  }

  window.addEventListener("scroll", updateCinemaFromScroll, { passive: true });
  updateCinemaFromScroll();

  // Clickable right-edge chapter rail buttons
  railBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!cinemaTrack) return;
      const jump = parseFloat(btn.dataset.jump || "0");
      const scrollable = cinemaTrack.offsetHeight - window.innerHeight;
      const dest = cinemaTrack.offsetTop + scrollable * jump;
      if (lenis) {
        lenis.scrollTo(dest);
      } else {
        window.scrollTo({ top: dest, behavior: "smooth" });
      }
    });
  });

  // Subtle GSAP reveals & process hairline draw below the cinema section
  if (hasGSAP && !prefersReducedMotion) {
    const { gsap } = window;

    gsap.to("#processLineFill", {
      width: "100%",
      ease: "none",
      scrollTrigger: {
        trigger: "#processo",
        start: "top 74%",
        end: "bottom 60%",
        scrub: 0.6,
      },
    });

    gsap.utils.toArray(".gs-reveal").forEach((el) => {
      gsap.fromTo(
        el,
        { y: 28, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.75,
          ease: "power2.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        }
      );
    });
  }

  /* ===================================================================
     4. UI CONTROLS: MOBILE MENU, PRICING TABS & EDIT MAX VIDEO
  =================================================================== */
  const navToggle = document.getElementById("navToggle");
  const mobileMenu = document.getElementById("mobileMenu");
  if (navToggle && mobileMenu) {
    navToggle.addEventListener("click", () => {
      const open = navToggle.classList.toggle("open");
      mobileMenu.classList.toggle("open", open);
      navToggle.setAttribute("aria-expanded", String(open));
      mobileMenu.setAttribute("aria-hidden", String(!open));
    });
    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        navToggle.classList.remove("open");
        mobileMenu.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
        mobileMenu.setAttribute("aria-hidden", "true");
      });
    });
  }

  // Pricing Tabs
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("active", active);
        b.setAttribute("aria-selected", String(active));
      });
      tabPanels.forEach((p) => p.classList.toggle("active", p.id === `tab-${target}`));
    });
  });

  // Edit Max Video Controls & Progress Bar
  const video = document.getElementById("editMaxVideo");
  const muteBtn = document.getElementById("toggleMute");
  const playBtn = document.getElementById("togglePlay");
  const videoFill = document.getElementById("videoProgressFill");
  if (video && muteBtn && playBtn) {
    muteBtn.addEventListener("click", () => {
      video.muted = !video.muted;
      muteBtn.textContent = video.muted ? "🔇 Ativar Som" : "🔊 Som Ligado";
    });
    playBtn.addEventListener("click", () => {
      if (video.paused) {
        video.play();
        playBtn.textContent = "⏸ Pausar";
      } else {
        video.pause();
        playBtn.textContent = "▶ Reproduzir";
      }
    });
    video.addEventListener("timeupdate", () => {
      if (videoFill && video.duration) {
        videoFill.style.width = `${(video.currentTime / video.duration) * 100}%`;
      }
    });
  }
});
