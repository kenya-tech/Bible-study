// Page transitions: which way to slide, a sweep bar, and cards that rise on scroll.
const ORDER = ["home", "bible", "story", "questions", "prayers", "public-chat", "give", "membership"];
let current = "";

function onPage(id) {
  if (id === current) return;
  if (current) {
    document.body.dataset.dir = ORDER.indexOf(id) < ORDER.indexOf(current) ? "back" : "forward";
    const bar = document.createElement("div");
    bar.className = "fx-sweep";
    bar.addEventListener("animationend", () => bar.remove());
    document.body.append(bar);
  }
  current = id;
  document.body.dataset.section = id;
}

const sections = document.querySelectorAll(".page-section");
const watcher = new MutationObserver(() => {
  const open = document.querySelector(".page-section.active-section");
  if (open) onPage(open.id);
});
sections.forEach(s => watcher.observe(s, { attributes: true, attributeFilter: ["class"] }));
const first = document.querySelector(".page-section.active-section");
if (first) onPage(first.id);

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    entry.target.classList.replace("fx-wait", "fx-in");
    reveal.unobserve(entry.target);
  }), { rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll(".bento-card, .story-card p, .verse-card, .question-card, .prayer-card, .next-step")
    .forEach(card => { card.classList.add("fx-wait"); reveal.observe(card); });
}
