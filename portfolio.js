// Portfolio layer: reveals, clock, hero mascot exit/parallax, RGB chips.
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

  // Hero exit: the mascot is the hero, not a companion. Scrolling
  // parallaxes it up, scales it down and fades it out (CSS reads
  // --exit); past the hero it's gone and never covers the sections.
  const megas = document.querySelectorAll(".mega, .mega-front");
  const bar = document.querySelector(".progress");
  const root = document.documentElement;
  let ticking = false;
  const onScroll = () => {
    if (ticking) return; ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY, vh = innerHeight;
      const exit = reduced ? (y > vh * 0.55 ? 1 : 0)
                           : Math.min(1, Math.max(0, y / (vh * 0.85)));
      root.style.setProperty("--exit", exit.toFixed(3));
      document.body.classList.toggle("past-hero", y > vh * 0.55);
      document.body.classList.toggle("hero-gone", y > vh * 1.05);
      const max = document.documentElement.scrollHeight - vh;
      if (bar) bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
      if (y < vh * 1.2) megas.forEach((m) => {
        m.style.translate = reduced ? "-50% -50%"
          : `calc(-50% + ${px * -18}px) calc(-50% + ${y * 0.16}px)`;
      });
    });
  };
  addEventListener("scroll", onScroll, { passive: true });

  // Pointer parallax: mascot, stage and type drift at different
  // rates (CSS reads --px/--py). Desktop hover only, hero only.
  let px = 0, py = 0, tx = 0, ty = 0, raf = 0;
  const drift = () => {
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    root.style.setProperty("--px", px.toFixed(3));
    root.style.setProperty("--py", py.toFixed(3));
    if (Math.abs(tx - px) > 0.001 || Math.abs(ty - py) > 0.001) raf = requestAnimationFrame(drift);
    else raf = 0;
  };
  if (!reduced && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    addEventListener("pointermove", (e) => {
      if (scrollY > innerHeight) return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(drift);
    }, { passive: true });
  }
  onScroll();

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
