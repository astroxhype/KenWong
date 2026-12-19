// Portfolio layer: reveals, clock, mascot companion sizing, RGB chips.
// Everything degrades quietly; the mascot engine owns --accent.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // live India clock, javii-style corner meta
  const clocks = document.querySelectorAll(".clock time");
  const tick = () => {
    const t = new Intl.DateTimeFormat("en-IN", {
      hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: false, timeZone: "Asia/Kolkata",
    }).format(new Date());
    clocks.forEach((c) => (c.textContent = `${t} IST — India`));
  };
  tick(); setInterval(tick, 1000);

  // scroll reveals
  const io = new IntersectionObserver((es) => {
    for (const e of es) if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  // mascot shrinks to companion size past the hero; progress bar; mega parallax
  const mega = document.querySelector(".mega");
  const bar = document.querySelector(".progress");
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, vh = innerHeight;
      document.body.classList.toggle("past-hero", y > vh * 0.72);
      const max = document.documentElement.scrollHeight - vh;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      if (mega && !reduced && y < vh * 1.2) mega.style.translate = `-50% ${y * 0.22}px`;
    });
  };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // card spotlight follows the cursor
  if (matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("pointermove", (e) => {
        const r = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
        card.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
      });
    });
  }

  // RGB chips drive the mascot's own 1–8 lighting shortcuts
  const bloom = document.querySelector("#bloom");
  document.querySelectorAll("[data-rgb]").forEach((chip) => {
    chip.addEventListener("click", () => {
      bloom.dispatchEvent(new KeyboardEvent("keydown", { key: chip.dataset.rgb, bubbles: true }));
      bloom.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "nearest" });
    });
  });

  // playground DJ row reuses the hero surprise button
  document.querySelector("[data-dj]")?.addEventListener("click", () => {
    document.querySelector("#surprise")?.click();
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  });

  // footer copy-discord + back to top
  const dc = document.querySelector("[data-copy-discord]");
  dc?.addEventListener("click", async () => {
    try { await navigator.clipboard.writeText("keonaesen"); dc.textContent = "Discord copied ✓"; }
    catch { dc.textContent = "Discord — keonaesen"; }
    setTimeout(() => (dc.textContent = "Discord — keonaesen"), 2200);
  });
  document.querySelector("[data-top]")?.addEventListener("click", () =>
    scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }));
})();
