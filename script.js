document.addEventListener("DOMContentLoaded", () => {
  // 1. Scroll Progress Bar + Navbar State + Parallax Orbs
  const progressBar = document.getElementById("scrollProgress");
  const navbar = document.getElementById("navbar");
  const parallaxOrbs = document.querySelectorAll("[data-parallax]");

  const handleScroll = () => {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
    if (progressBar) progressBar.style.width = `${pct}%`;

    if (navbar) {
      navbar.classList.toggle("scrolled", scrollTop > 24);
    }

    parallaxOrbs.forEach((orb) => {
      const speed = parseFloat(orb.dataset.parallax || "0.1");
      orb.style.transform = `translate3d(0, ${scrollTop * speed}px, 0)`;
    });
  };

  window.addEventListener("scroll", handleScroll, { passive: true });
  handleScroll();

  // 2. Smooth Scroll-Reveal Animations via IntersectionObserver
  const revealEls = document.querySelectorAll(".reveal, .reveal-left, .reveal-right, .reveal-scale");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const delay = parseInt(entry.target.dataset.delay || "0", 10);
          setTimeout(() => {
            entry.target.classList.add("in-view");
          }, delay);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14, rootMargin: "0px 0px -40px 0px" }
  );

  revealEls.forEach((el) => observer.observe(el));

  // 3. Pricing Category Tabs
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => {
        b.classList.toggle("active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      tabPanels.forEach((panel) => {
        panel.classList.toggle("active", panel.id === `tab-${target}`);
      });
    });
  });

  // 4. Edit Max Comparison Video Controls
  const video = document.getElementById("editMaxVideo");
  const muteBtn = document.getElementById("toggleMute");
  const playBtn = document.getElementById("togglePlay");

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
  }

  // 5. Subtle 3D Tilt Effect on Cards (desktop only)
  const tiltCards = document.querySelectorAll(".tilt-card");
  if (window.matchMedia("(pointer: fine)").matches) {
    tiltCards.forEach((card) => {
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const x = (e.clientX - rect.left) / rect.width - 0.5;
        const y = (e.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateX(${(-y * 5).toFixed(2)}deg) rotateY(${(x * 5).toFixed(2)}deg) translateY(-4px)`;
      });
      card.addEventListener("mouseleave", () => {
        card.style.transform = "";
      });
    });
  }
});
