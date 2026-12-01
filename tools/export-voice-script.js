// Dumps the exact text each avatar reads, one block per section, into tools/voice-script.md.
// Record (or generate) one clip per block and save it as assets/voice/<id>.mp3.
// Usage: node tools/export-voice-script.js   (needs Playwright + Chromium)
const path = require("path");
const fs = require("fs");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto("file://" + path.resolve(__dirname, "..", "index.html"));
  const blocks = await page.evaluate(() => {
    const READ_SEL = "h1, h2, h3, h4, p, li, blockquote, figcaption, .impact-item";
    const text = (container) => {
      const parts = [];
      container.querySelectorAll(READ_SEL).forEach((el) => {
        if (el.closest(".section-buddy, .hero-buddy-card, .intro, .contact-links")) return;
        const parentMatch = el.parentElement?.closest(READ_SEL);
        if (parentMatch && container.contains(parentMatch)) return;
        const clone = el.cloneNode(true);
        clone.querySelectorAll(".section-index, i, .wave-emoji").forEach((n) => n.remove());
        let t = clone.textContent.replace(/\s+/g, " ").trim();
        if (!t) return;
        t = t.replace(/\s*·\s*/g, ", ").replace(/(\d)\s*[–-]\s*(\w)/g, "$1 to $2").replace(/\s*&\s*/g, " and ");
        if (!/[.!?:]$/.test(t)) t += ".";
        parts.push(t);
      });
      return parts.join(" ");
    };
    const hero = document.getElementById("home");
    const out = [{ id: "home", text: "Hi! I'm Susrita. " + text(hero.querySelector(".hero-copy") || hero) }];
    document.querySelectorAll("section.section[id]").forEach((s) => out.push({ id: s.id, text: text(s) }));
    return out;
  });
  await browser.close();
  const md = ["# Voice script", "", "Save each clip as `assets/voice/<id>.mp3`.", ""];
  blocks.forEach((b) => md.push(`## ${b.id}  →  assets/voice/${b.id}.mp3`, "", b.text, ""));
  fs.writeFileSync(path.join(__dirname, "voice-script.md"), md.join("\n"));
  console.log(blocks.map((b) => `${b.id}: ${b.text.split(/\s+/).length} words`).join("\n"));
})();
