// The Bible page: read, search names or words, and explore a topic.
// Text: Catholic Public Domain Version (73 books), loaded only when the page is opened.
import { TOPICS } from "./topics.js";

const $ = id => document.getElementById(id);
const section = $("bible");
const reader = $("bible-text"); // absent on the Bible Study page, which only has topics
const PLACE = "stmonica-reading-place";
const PAGE = 30;
const NT_START = 46; // index of Matthew
let books = null;
let loading = null;

const el = (tag, text = "", cls = "") => {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
};
const escapeRegex = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// older spellings people may type
const SPELLINGS = { elias: "Elijah", noe: "Noah", isaias: "Isaiah", jeremias: "Jeremiah", josue: "Joshua", osee: "Hosea" };
const STOP = new Set("about after again also because been being bible could does doing feel feeling from give have having help just like make more much need please really show some tell than that their them then there these they thing things this those verse verses want what when where which while with would your into very should god lord".split(" "));

function load() {
  if (!loading) {
    $("bible-status").textContent = "Opening the Bible…";
    loading = fetch("bible/cpdv.json?v=1")
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(data => { books = data; setup(); $("bible-status").textContent = ""; })
      .catch(() => {
        loading = null;
        $("bible-status").textContent = "Could not load the Bible. Check your connection and open the page again.";
      });
  }
  return loading;
}

function setup() {
  if (!reader) return;
  books.forEach(([name], i) => {
    $("bible-book").add(new Option(name, i));
    $("bible-filter").add(new Option(name, i));
  });
  // open at the verse asked for, or where the reader left off
  const ref = new URLSearchParams(location.search).get("ref") || "";
  let place = [0, 0];
  try { place = JSON.parse(localStorage.getItem(PLACE)) || place; } catch {}
  $("bible-book").value = place[0];
  fillChapters();
  $("bible-chapter").value = place[1];
  showChapter();
  if (/^\d+\.\d+\.\d+$/.test(ref)) goTo(...ref.split(".").map(Number));
}

/* ---------- tabs ---------- */
function openTab(name) {
  section.querySelectorAll("[data-bible-panel]").forEach(p => p.hidden = p.dataset.biblePanel !== name);
  section.querySelectorAll("[data-bible-tab]").forEach(b =>
    b.setAttribute("aria-selected", String(b.dataset.bibleTab === name)));
}
section.querySelectorAll("[data-bible-tab]").forEach(b => b.onclick = () => openTab(b.dataset.bibleTab));

/* ---------- read ---------- */
function fillChapters() {
  const list = books[$("bible-book").value][1];
  $("bible-chapter").replaceChildren(...list.map((_, i) => new Option(`Chapter ${i + 1}`, i)));
}

function showChapter(highlight = 0) {
  const b = +$("bible-book").value, c = +$("bible-chapter").value;
  const [name, chapters] = books[b];
  try { localStorage.setItem(PLACE, JSON.stringify([b, c])); } catch {}
  const out = $("bible-text");
  out.replaceChildren(el("h3", `${name} ${c + 1}`));
  chapters[c].forEach((text, i) => {
    if (!text) return;
    const p = el("p", "", i + 1 === highlight ? "bible-mark" : "");
    p.append(el("sup", String(i + 1)), ` ${text}`);
    out.append(p);
  });
  $("bible-prev").disabled = b === 0 && c === 0;
  $("bible-next").disabled = b === books.length - 1 && c === chapters.length - 1;
  if (highlight) out.querySelector(".bible-mark")?.scrollIntoView({ block: "center" });
}

function goTo(b, c, verse = 0) {
  if (!reader) { location.href = `bible.html?ref=${b}.${c}.${verse}`; return; }
  openTab("read");
  $("bible-book").value = b;
  fillChapters();
  $("bible-chapter").value = c;
  showChapter(verse);
}

function step(direction) {
  let b = +$("bible-book").value, c = +$("bible-chapter").value + direction;
  if (c < 0) { b -= 1; c = books[b][1].length - 1; }
  else if (c >= books[b][1].length) { b += 1; c = 0; }
  goTo(b, c);
  $("bible-text").scrollIntoView();
}
if (reader) {
$("bible-book").onchange = () => { fillChapters(); showChapter(); };
$("bible-chapter").onchange = () => showChapter();
$("bible-prev").onclick = () => step(-1);
$("bible-next").onclick = () => step(1);
}

/* ---------- shared verse list ---------- */
function* verses(scope = "all") {
  for (let b = 0; b < books.length; b++) {
    if (scope === "ot" && b >= NT_START) continue;
    if (scope === "nt" && b < NT_START) continue;
    if (scope !== "all" && scope !== "ot" && scope !== "nt" && b !== +scope) continue;
    for (let c = 0; c < books[b][1].length; c++) {
      for (let v = 0; v < books[b][1][c].length; v++) {
        if (books[b][1][c][v]) yield { b, c, v, text: books[b][1][c][v] };
      }
    }
  }
}

function card(hit, pattern) {
  const item = el("button", "", "bible-verse");
  item.type = "button";
  item.append(el("strong", `${books[hit.b][0]} ${hit.c + 1}:${hit.label || hit.v + 1}`));
  const body = el("span");
  if (pattern) {
    hit.text.split(pattern).forEach((part, i) => body.append(i % 2 ? el("mark", part) : part));
  } else {
    body.textContent = hit.text;
  }
  item.append(body);
  item.onclick = () => { goTo(hit.b, hit.c, hit.v + 1); };
  return item;
}

function paged(container, hits, pattern) {
  let shown = 0;
  const list = el("div");
  const more = el("button", "Show more", "bible-button");
  more.type = "button";
  const add = () => {
    hits.slice(shown, shown + PAGE).forEach(h => list.append(card(h, pattern)));
    shown += PAGE;
    more.hidden = shown >= hits.length;
  };
  more.onclick = add;
  container.append(list, more);
  add();
}

function topBooks(hits) {
  const count = new Map();
  hits.forEach(h => count.set(h.b, (count.get(h.b) || 0) + 1));
  return [...count].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([b, n]) => `${books[b][0]} (${n})`).join(", ");
}

/* ---------- go to a reference: "Proverbs 27", "Prov 27:17", "1 Cor 13:4-7" ---------- */
// short forms that are not simply the start of the book's name
const SHORT = { gn: "genesis", dt: "deuteronomy", jdg: "judges", jgs: "judges", ps: "psalms", psalm: "psalms", pss: "psalms", prv: "proverbs", pr: "proverbs",
  qoheleth: "ecclesiastes", songofsongs: "songofsolomon", canticles: "songofsolomon", ecclesiasticus: "sirach", ben: "sirach",
  mt: "matthew", mk: "mark", mr: "mark", lk: "luke", jn: "john", jhn: "john", phil: "philippians", phlm: "philemon", jas: "james",
  revelation: "revelationofjohn", apocalypse: "revelationofjohn", rv: "revelationofjohn",
  "1jn": "1john", "2jn": "2john", "3jn": "3john" };

function findBook(typed) {
  let key = typed.toLowerCase()
    .replace(/^(iii|third|3rd)\s+/, "3").replace(/^(ii|second|2nd)\s+/, "2").replace(/^(i|first|1st)\s+/, "1")
    .replace(/[^a-z0-9]/g, "");
  key = SHORT[key] || key;
  const names = books.map(b => b[0].toLowerCase().replace(/[^a-z0-9]/g, ""));
  const exact = names.indexOf(key);
  if (exact >= 0) return exact;
  return key.replace(/^\d/, "").length >= 3 ? names.findIndex(n => n.startsWith(key)) : -1;
}

// returns true when the input was a reference and has been handled
function openReference(input) {
  const m = input.trim().match(/^((?:[1-3]|i{1,3}|1st|2nd|3rd|first|second|third)?\s*[a-z][a-z .]*?)\.?\s*(\d+)(?:\s*[:.v ]\s*(\d+)(?:\s*-\s*\d+)?)?$/i);
  if (!m) return false;
  const b = findBook(m[1].trim());
  if (b < 0) return false;
  const [name, chapters] = books[b];
  let chapter = +m[2], verse = +(m[3] || 0);
  if (chapters.length === 1 && !m[3]) { verse = chapter; chapter = 1; } // "Jude 5"
  const out = $("bible-results");
  if (!chapters[chapter - 1] || verse > chapters[chapter - 1].length) {
    out.replaceChildren(el("p", chapters[chapter - 1]
      ? `${name} ${chapter} has ${chapters[chapter - 1].length} verses.`
      : `${name} has ${chapters.length} chapter${chapters.length === 1 ? "" : "s"}.`));
    return true;
  }
  out.replaceChildren();
  goTo(b, chapter - 1, verse);
  if (name === "Psalms") {
    $("bible-text").querySelector("h3").after(el("p", "Looking for a psalm from another Bible? Its number is often one lower here (the usual Psalm 23 is 22).", "bible-note"));
  }
  if (!verse) $("bible-text").scrollIntoView();
  return true;
}

/* ---------- search names and words ---------- */
// "Ruth" finds Ruth. "David, Jonathan" finds verses naming both.
function search(input) {
  const terms = input.split(",").map(t => t.trim()).filter(Boolean)
    .map(t => SPELLINGS[t.toLowerCase()] || t).slice(0, 4);
  const out = $("bible-results");
  out.replaceChildren();
  if (!terms.length || terms.some(t => t.length < 2)) {
    out.append(el("p", "Type a name or word, for example Ruth, Peter or David, Jonathan."));
    return;
  }
  const bounded = t => `(?<![\\p{L}])${escapeRegex(t)}(?![\\p{L}])`;
  const each = terms.map(t => new RegExp(bounded(t), "iu"));
  const marker = new RegExp(`(${terms.map(bounded).join("|")})`, "iu");
  const hits = [...verses($("bible-filter").value)].filter(h => each.every(r => r.test(h.text)));

  out.append(el("p", `${hits.length} verse${hits.length === 1 ? "" : "s"} mention ${terms.join(" and ")}.`, "bible-summary"));
  if (!hits.length) return;
  out.append(el("p", `Most in: ${topBooks(hits)}`, "bible-note"));
  paged(out, hits, marker);
}
if (reader) $("bible-search-form").onsubmit = async e => {
  e.preventDefault();
  await load();
  const input = $("bible-query").value;
  if (books && !openReference(input)) search(input);
};
section.querySelectorAll("[data-name]").forEach(chip => chip.onclick = () => {
  $("bible-query").value = chip.dataset.name;
  $("bible-search-form").requestSubmit();
});

/* ---------- explore a topic ---------- */
function passage(ref) {
  const m = ref.match(/^(.+) (\d+):(\d+)(?:-(\d+))?$/);
  const b = books.findIndex(x => x[0] === m[1]);
  const c = +m[2] - 1, from = +m[3], to = +(m[4] || m[3]);
  return {
    b, c, v: from - 1,
    label: m[4] ? `${from}-${to}` : String(from),
    text: books[b][1][c].slice(from - 1, to).join(" ")
  };
}

function matchTopics(input) {
  const words = input.toLowerCase().match(/[a-z]+/g) || [];
  return TOPICS
    .map(t => ({ t, score: words.filter(w => t.words.split(" ").includes(w)).length }))
    .filter(x => x.score)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2)
    .map(x => x.t);
}

const CRISIS = /suicid|kill(ing)? myself|end(ing)? my life|want to die|wish i (was|were) dead|self.?harm|hurt(ing)? myself|cut(ting)? myself|no reason to live/i;

function explore(input) {
  const out = $("topic-results");
  out.replaceChildren();
  if (!input.trim()) return;

  if (CRISIS.test(input)) {
    const help = el("div", "", "bible-help");
    help.append(
      el("strong", "You matter, and you do not have to carry this alone."),
      el("p", "Please talk to someone now. Kenya Red Cross: 1199 (free). Befrienders Kenya: 0722 178 177 (weekdays, 9am to 5pm). If you are in immediate danger, call 999 or 112 or go to the nearest hospital."),
      el("p", "Tell someone you trust, such as a friend, a family member or your chaplain, and ask them to stay with you."),
      el("p", "The Lord is near to those who are troubled in heart. (Psalm 33:19)"));
    out.append(help);
    return;
  }

  const topics = matchTopics(input);
  if (topics.length) {
    topics.forEach(t => {
      out.append(el("h3", t.name), el("p", t.note, "bible-note"), el("h4", "Key passages"));
      t.refs.forEach(ref => out.append(card(passage(ref))));
      const find = new RegExp(`(?<![\\p{L}])(${t.find})(?![\\p{L}])`, "iu");
      const hits = [...verses()].filter(h => find.test(h.text));
      const more = el("details");
      more.append(el("summary", `See ${hits.length} more verses on these words`),
        el("p", `Most in: ${topBooks(hits)}`, "bible-note"));
      more.addEventListener("toggle", () => paged(more, hits, find), { once: true });
      out.append(more);
    });
    return;
  }

  // no hand-picked topic: rank verses by how many of the person's words they contain
  const words = [...new Set((input.toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !STOP.has(w)))].slice(0, 6);
  const tests = words.map(w => new RegExp(`(?<![\\p{L}])${w}`, "iu"));
  const hits = [...verses()]
    .map(h => ({ ...h, score: tests.filter(r => r.test(h.text)).length }))
    .filter(h => h.score)
    .sort((a, b) => b.score - a.score);
  if (!hits.length) {
    out.append(el("p", "No match found. Try one or two simple words, such as hope, work or forgiveness."));
    return;
  }
  out.append(el("p", `Verses that use your words: ${words.join(", ")}`, "bible-summary"),
    el("p", `Most in: ${topBooks(hits)}`, "bible-note"));
  paged(out, hits, new RegExp(`(?<![\\p{L}])((?:${words.join("|")})\\p{L}*)`, "iu"));
}
if ($("topic-form")) $("topic-form").onsubmit = async e => {
  e.preventDefault();
  await load();
  if (books) explore($("topic-query").value);
};
TOPICS.forEach(t => {
  if (!$("topic-chips")) return;
  const chip = el("button", t.name, "bible-chip");
  chip.type = "button";
  chip.onclick = () => { $("topic-query").value = t.words.split(" ")[0]; $("topic-form").requestSubmit(); };
  $("topic-chips").append(chip);
});

/* ---------- load only when the page is visible ---------- */
new MutationObserver(() => { if (!section.hidden && section.classList.contains("active-section")) load(); })
  .observe(section, { attributes: true });
if (section.classList.contains("active-section")) load();
