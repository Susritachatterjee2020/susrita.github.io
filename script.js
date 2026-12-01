"use strict";

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* -------------------------------------------------
   Theme toggle (light / dark) with persistence
   ------------------------------------------------- */
const themeToggle = document.getElementById("theme-toggle");
const themeIcon = themeToggle?.querySelector("i");
const storedTheme = (() => {
  try { return localStorage.getItem("theme"); } catch { return null; }
})();
const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  if (themeIcon) {
    themeIcon.className = theme === "dark" ? "bx bx-moon" : "bx bx-sun";
  }
  themeToggle?.setAttribute("aria-pressed", String(theme === "dark"));
}

applyTheme(storedTheme || (systemPrefersDark ? "dark" : "light"));

themeToggle?.addEventListener("click", () => {
  const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
  applyTheme(next);
  try { localStorage.setItem("theme", next); } catch { /* ignore */ }
});

/* -------------------------------------------------
   Mobile navigation
   ------------------------------------------------- */
const menuToggle = document.getElementById("menu-toggle");
const navLinksWrap = document.getElementById("nav-links");
const navLinks = document.querySelectorAll("#nav-links a");

function closeMenu() {
  navLinksWrap?.classList.remove("open");
  menuToggle?.setAttribute("aria-expanded", "false");
  const icon = menuToggle?.querySelector("i");
  if (icon) icon.className = "bx bx-menu";
}

menuToggle?.addEventListener("click", () => {
  const isOpen = navLinksWrap?.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(Boolean(isOpen)));
  const icon = menuToggle.querySelector("i");
  if (icon) icon.className = isOpen ? "bx bx-x" : "bx bx-menu";
});

navLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    const targetId = link.getAttribute("href");
    if (targetId && targetId.startsWith("#")) {
      const target = document.querySelector(targetId);
      if (target) {
        event.preventDefault();
        target.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" });
      }
    }
    closeMenu();
  });
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

/* -------------------------------------------------
   Navbar state + scroll progress bar
   ------------------------------------------------- */
const navbar = document.getElementById("navbar");
const progressBar = document.querySelector(".scroll-progress span");
const toTop = document.getElementById("to-top");

function onScroll() {
  const scrollTop = window.scrollY || document.documentElement.scrollTop;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const progress = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;

  if (progressBar) progressBar.style.width = `${progress}%`;
  navbar?.classList.toggle("scrolled", scrollTop > 20);
  toTop?.classList.toggle("visible", scrollTop > 600);
}

let ticking = false;
window.addEventListener("scroll", () => {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      onScroll();
      ticking = false;
    });
    ticking = true;
  }
}, { passive: true });
onScroll();

toTop?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
});

/* -------------------------------------------------
   Reveal-on-scroll
   ------------------------------------------------- */
const revealItems = document.querySelectorAll(".reveal");

function revealAll() {
  revealItems.forEach((item) => item.classList.add("visible"));
}

if (prefersReducedMotion || !("IntersectionObserver" in window)) {
  revealAll();
} else {
  // Opt in to the hide-then-animate behaviour only now that we know we can undo it.
  document.documentElement.classList.add("js-anim");

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  revealItems.forEach((item) => revealObserver.observe(item));

  // Safety net: never leave content hidden if the observer misbehaves
  // (throttled tab, restored scroll position, deep link, etc.).
  window.setTimeout(revealAll, 2500);
  window.addEventListener("load", () => window.setTimeout(revealAll, 400));
}

/* -------------------------------------------------
   Animated stat counters
   ------------------------------------------------- */
const counters = document.querySelectorAll("[data-count]");

function animateCount(el) {
  const target = Number(el.dataset.count) || 0;
  const suffix = el.dataset.suffix || "";
  if (prefersReducedMotion) {
    el.textContent = `${target}${suffix}`;
    return;
  }
  const duration = 1400;
  const start = performance.now();
  function tick(now) {
    const p = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - p, 3);
    el.textContent = `${Math.round(target * eased)}${suffix}`;
    if (p < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

if ("IntersectionObserver" in window) {
  const countObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          animateCount(entry.target);
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.6 }
  );
  counters.forEach((el) => countObserver.observe(el));
} else {
  counters.forEach((el) => { el.textContent = `${el.dataset.count}${el.dataset.suffix || ""}`; });
}

/* -------------------------------------------------
   Active nav link on scroll
   ------------------------------------------------- */
const sections = document.querySelectorAll("main section[id], header.hero[id]");

if ("IntersectionObserver" in window) {
  const navObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const id = entry.target.getAttribute("id");
        if (!id || !entry.isIntersecting) return;
        navLinks.forEach((link) => {
          link.classList.toggle("active", link.getAttribute("href") === `#${id}`);
        });
      });
    },
    { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
  );
  sections.forEach((section) => navObserver.observe(section));
}

/* -------------------------------------------------
   Footer year
   ------------------------------------------------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());

/* -------------------------------------------------
   Avatar intro: pop up, wave hello, then fade away.
   The hero avatar pops in afterwards and waves on tap/hover.
   ------------------------------------------------- */
(() => {
  const root = document.documentElement;
  const intro = document.getElementById("intro");
  const introBuddy = intro?.querySelector(".buddy");
  const skipBtn = document.getElementById("intro-skip");
  const heroBuddy = document.getElementById("hero-buddy");

  function wave(buddy) {
    if (!buddy || prefersReducedMotion) return;
    buddy.classList.remove("waving");
    void buddy.offsetWidth; // restart the animation
    buddy.classList.add("waving");
  }
  [introBuddy, heroBuddy].forEach((b) =>
    b?.addEventListener("animationend", (e) => {
      if (e.animationName === "wave-arm") b.classList.remove("waving");
    })
  );

  function greetInHero() {
    if (!heroBuddy || prefersReducedMotion) return;
    heroBuddy.classList.add("popped");
    window.setTimeout(() => wave(heroBuddy), 650);
  }

  heroBuddy?.addEventListener("mouseenter", () => {
    if (!heroBuddy.classList.contains("waving")) wave(heroBuddy);
  });

  if (!intro || !root.classList.contains("show-intro")) {
    intro?.remove();
    greetInHero();
    return;
  }

  let finished = false;
  const timers = [];
  function finishIntro() {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    intro.classList.add("done");
    document.body.classList.remove("intro-active");
    window.setTimeout(() => {
      intro.remove();
      root.classList.remove("show-intro");
    }, 650);
    window.setTimeout(greetInHero, 350);
  }

  document.body.classList.add("intro-active");
  timers.push(window.setTimeout(() => wave(introBuddy), 1000)); // after the pop-up lands
  timers.push(window.setTimeout(finishIntro, 3600));
  skipBtn?.addEventListener("click", finishIntro);
  intro.addEventListener("click", finishIntro);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.key === "Enter" || e.key === " ") finishIntro();
  }, { once: true });
})();


/* -------------------------------------------------
   Section avatars: jump in when a section scrolls into view,
   point at the heading, and read the section aloud on tap.
   ------------------------------------------------- */
(() => {
  const synth = "speechSynthesis" in window ? window.speechSynthesis : null;
  const BUDDY_IMGS =
    '<img class="buddy-body" src="assets/girl-body.png" alt="" width="500" height="880">' +
    '<img class="buddy-arm" src="assets/girl-arm.png" alt="" width="500" height="880">';
  const BADGE_PLAY = '<i class="bx bx-volume-full" aria-hidden="true"></i>';
  const BADGE_STOP = '<i class="bx bx-stop" aria-hidden="true"></i>';

  /* ---- pick a soft, friendly voice ---- */
  const PREFERRED_VOICES = [
    /Microsoft (Aria|Jenny|Ava|Emma|Sonia|Libby|Natasha) Online/i,
    /Google UK English Female/i,
    /Samantha/i, /Karen/i, /Moira/i, /Tessa/i, /Serena/i, /Fiona/i,
    /Google US English/i,
    /Microsoft (Zira|Hazel|Susan)/i,
    /female/i,
  ];
  let voice = null;
  function pickVoice() {
    if (!synth) return;
    const voices = synth.getVoices().filter((v) => /^en/i.test(v.lang));
    for (const re of PREFERRED_VOICES) {
      const match = voices.find((v) => re.test(v.name));
      if (match) { voice = match; return; }
    }
    voice = voices[0] || null;
  }
  if (synth) {
    pickVoice();
    synth.addEventListener?.("voiceschanged", pickVoice);
  }

  /* ---- turn a section into speakable text ---- */
  const READ_SEL = "h1, h2, h3, h4, p, li, blockquote, figcaption, .impact-item";
  function sectionText(container) {
    const parts = [];
    container.querySelectorAll(READ_SEL).forEach((el) => {
      if (el.closest(".section-buddy, .hero-buddy-card, .intro, .contact-links")) return;
      const parentMatch = el.parentElement?.closest(READ_SEL);
      if (parentMatch && container.contains(parentMatch)) return; // avoid reading twice
      const clone = el.cloneNode(true);
      clone.querySelectorAll(".section-index, i, .wave-emoji").forEach((n) => n.remove());
      let text = clone.textContent.replace(/\s+/g, " ").trim();
      if (!text) return;
      text = text.replace(/\s*·\s*/g, ", ").replace(/(\d)\s*[–-]\s*(\w)/g, "$1 to $2").replace(/\s*&\s*/g, " and ");
      if (!/[.!?:]$/.test(text)) text += ".";
      parts.push(text);
    });
    return parts.join(" ");
  }

  // Browsers cut off very long utterances, so speak sentence-sized chunks.
  function chunk(text) {
    const sentences = text.match(/[^.!?]+[.!?]+["')\]]*\s*/g) || [text];
    const chunks = [];
    let cur = "";
    sentences.forEach((s) => {
      if ((cur + s).length > 220 && cur) { chunks.push(cur.trim()); cur = ""; }
      cur += s;
    });
    if (cur.trim()) chunks.push(cur.trim());
    return chunks;
  }

  /* ---- playback state ---- */
  let active = null; // { buddy, container }
  let runId = 0;

  function setIdle(entry) {
    if (!entry) return;
    entry.buddy.classList.remove("speaking");
    entry.container.classList.remove("reading-now");
    entry.buddy.setAttribute("aria-pressed", "false");
    const badge = entry.buddy.querySelector(".buddy-badge");
    if (badge) badge.innerHTML = BADGE_PLAY;
  }

  /* ---- recorded voice: assets/voice/<section-id>.mp3, browser TTS as fallback ---- */
  const VOICE_DIR = "assets/voice/";
  let audio = null;
  const missingClips = new Set();

  function finish(myRun) {
    if (myRun === runId) { setIdle(active); active = null; }
  }

  function playClip(key, myRun, fallback) {
    if (!key || missingClips.has(key)) { fallback(); return; }
    audio = new Audio(VOICE_DIR + key + ".mp3");
    audio.addEventListener("ended", () => finish(myRun));
    audio.addEventListener("error", () => {
      missingClips.add(key);
      if (myRun === runId) fallback();
    });
    audio.play().catch((err) => {
      // NotAllowedError etc. – fall back to synthetic speech; a missing file reports via "error"
      if (err && err.name !== "AbortError" && myRun === runId && !missingClips.has(key)) fallback();
    });
  }

  function stop() {
    runId++;
    if (audio) { audio.pause(); audio.removeAttribute("src"); audio.load(); audio = null; }
    synth?.cancel();
    setIdle(active);
    active = null;
  }

  function read(buddy, container, intro, key) {
    const wasMine = active && active.buddy === buddy;
    stop();
    if (wasMine) return; // second tap = stop

    const myRun = runId;
    active = { buddy, container };
    buddy.classList.remove("waving");
    buddy.classList.add("speaking");
    buddy.setAttribute("aria-pressed", "true");
    container.classList.add("reading-now");
    const badge = buddy.querySelector(".buddy-badge");
    if (badge) badge.innerHTML = BADGE_STOP;

    playClip(key, myRun, () => speak(container, intro, myRun));
  }

  function speak(container, intro, myRun) {
    if (!synth) { finish(myRun); return; }
    const chunks = chunk((intro ? intro + " " : "") + sectionText(container));
    chunks.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) { u.voice = voice; u.lang = voice.lang; } else { u.lang = "en-US"; }
      u.pitch = 1.2;  // a little brighter / sweeter
      u.rate = 0.95;  // unhurried
      u.volume = 1;
      if (i === chunks.length - 1) {
        u.onend = () => finish(myRun);
      }
      u.onerror = () => finish(myRun);
      synth.speak(u);
    });
  }

  window.addEventListener("pagehide", stop);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && active) stop(); });

  /* ---- hero avatar reads the hero ---- */
  const heroBuddy = document.getElementById("hero-buddy");
  const hero = document.getElementById("home");
  if (heroBuddy && hero) {
    heroBuddy.insertAdjacentHTML("beforeend", `<span class="buddy-badge">${BADGE_PLAY}</span>`);
    heroBuddy.addEventListener("click", () => read(heroBuddy, hero.querySelector(".hero-copy") || hero, "Hi! I'm Susrita.", hero.id));
  }

  /* ---- add an avatar to every section ---- */
  const targets = [
    ...document.querySelectorAll(".section > .section-heading"),
    ...document.querySelectorAll(".contact-card"),
  ];
  const buddies = [];
  targets.forEach((host) => {
    const section = host.closest("section") || host;
    const title = host.querySelector("h2")?.textContent.trim() || "this section";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "buddy section-buddy";
    btn.setAttribute("aria-label", `Read aloud: ${title}`);
    btn.setAttribute("aria-pressed", "false");
    btn.title = "Tap me to listen";
    btn.innerHTML = BUDDY_IMGS + `<span class="buddy-badge">${BADGE_PLAY}</span>`;
    host.classList.add("has-buddy");
    host.appendChild(btn);
    btn.addEventListener("click", () => read(btn, section, "", section.id));
    buddies.push(btn);
  });

  const canAnimate = document.documentElement.classList.contains("js-anim") && !prefersReducedMotion;
  if (!canAnimate || !("IntersectionObserver" in window)) {
    buddies.forEach((b) => b.classList.add("landed"));
    return;
  }
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      // small delay so she lands just after the heading slides in
      window.setTimeout(() => entry.target.classList.add("landed"), 250);
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.6 });
  buddies.forEach((b) => io.observe(b));
})();
