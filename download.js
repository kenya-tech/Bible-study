// "Download PDF": the reader picks a Bible passage, a prayer, this week's study or the verses on screen.
const el = (tag, props = {}, ...children) => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const fab = el("button", { type: "button", className: "pdf-fab", textContent: "⬇ PDF" });
fab.setAttribute("aria-label", "Download as PDF");

const what = el("select", { id: "pdf-what" },
  new Option("A Bible book or chapters", "bible"),
  new Option("Prayers", "prayers"),
  new Option("This week's story and questions", "study"),
  new Option("Verses I searched for", "results"));
const book = el("select", { id: "pdf-book" });
const from = el("select", { id: "pdf-from" });
const to = el("select", { id: "pdf-to" });
const prayer = el("select", { id: "pdf-prayer" });
const label = (text, field) => el("label", {}, text, field);
const bibleFields = el("div", {}, label("Book", book), label("From chapter", from), label("To chapter", to));
const prayerFields = el("div", {}, label("Which prayer", prayer));
const message = el("p", { className: "bible-note" });
message.setAttribute("role", "status");
const cancel = el("button", { type: "button", textContent: "Close" });
const go = el("button", { type: "button", className: "primary", textContent: "Download" });
const dialog = el("dialog", { className: "pdf-dialog" },
  el("h3", { textContent: "Download as PDF" }),
  label("What would you like?", what), bibleFields, prayerFields, message,
  el("div", { className: "pdf-actions" }, cancel, go));
document.body.append(fab, dialog);

/* ---------- loading ---------- */
let bible = null;
async function loadBible() {
  if (!bible) {
    const response = await fetch("bible/cpdv.json?v=1");
    if (!response.ok) throw new Error("Could not load the Bible.");
    bible = await response.json();
  }
  return bible;
}

let library = null;
function loadPdfLibrary() {
  if (!library) {
    library = new Promise((resolve, reject) => {
      const script = el("script", { src: "vendor/jspdf.umd.min.js" });
      script.onload = () => resolve(window.jspdf.jsPDF);
      script.onerror = () => { library = null; script.remove(); reject(new Error("Could not load the PDF tool.")); };
      document.head.append(script);
    });
  }
  return library;
}

/* ---------- choices ---------- */
function fillChapters() {
  const count = bible[book.value][1].length;
  [from, to].forEach(select => select.replaceChildren(
    ...Array.from({ length: count }, (_, i) => new Option(i + 1, i))));
  to.value = count - 1;
}
book.onchange = fillChapters;
from.onchange = () => { if (+to.value < +from.value) to.value = from.value; };

async function refresh() {
  message.textContent = "";
  bibleFields.hidden = what.value !== "bible";
  prayerFields.hidden = what.value !== "prayers";
  if (what.value === "bible" && !book.length && dialog.open) {
    try {
      await loadBible();
      bible.forEach(([name], i) => book.add(new Option(name, i)));
      fillChapters();
    } catch (error) { message.textContent = error.message; }
  }
}
what.onchange = refresh;

// offer only what this page can produce
const has = { bible: "#bible-text", prayers: "#prayers", study: "#story", results: "#bible-results, #topic-results" };
[...what.options].forEach(o => {
  if (o.value !== "bible" && !document.querySelector(has[o.value])) o.remove();
  else if (o.value === "bible" && !document.querySelector(has.bible)) o.remove();
});
refresh();

fab.onclick = () => {
  const names = [...document.querySelectorAll("#prayers .prayer-card h3")].map(h => h.textContent);
  prayer.replaceChildren(new Option("All prayers", "all"), ...names.map((n, i) => new Option(n, i)));
  const page = document.body.dataset.section;
  if (page === "prayers") what.value = "prayers";
  if (page === "study") what.value = "study";
  dialog.showModal();
  refresh();
};
cancel.onclick = () => dialog.close();

/* ---------- content: a list of [style, text] ---------- */
const text = node => node.textContent.replace(/\s+/g, " ").trim();

const BUILD = {
  async bible() {
    await loadBible();
    const [name, chapters] = bible[book.value];
    const a = +from.value, b = Math.max(a, +to.value);
    const blocks = [["title", name]];
    for (let c = a; c <= b; c++) {
      blocks.push(["heading", `Chapter ${c + 1}`]);
      chapters[c].forEach((verse, i) => { if (verse) blocks.push(["body", `${i + 1}  ${verse}`]); });
    }
    blocks.push(["note", "Catholic Public Domain Version"]);
    return { file: `${name} ${a + 1}${b > a ? "-" + (b + 1) : ""}`, blocks };
  },
  async prayers() {
    const all = [...document.querySelectorAll("#prayers .prayer-card")];
    const chosen = prayer.value === "all" ? all : [all[+prayer.value]];
    const blocks = [["title", "Catholic Prayers"]];
    chosen.forEach(card => {
      blocks.push(["heading", text(card.querySelector("h3"))]);
      card.querySelectorAll(".prayer-part > *").forEach(n =>
        blocks.push([n.tagName === "H4" ? "sub" : "body", text(n)]));
    });
    return { file: chosen.length === 1 ? text(chosen[0].querySelector("h3")) : "Catholic Prayers", blocks };
  },
  async study() {
    const title = text(document.querySelector("#story h2")) || "Bible study";
    const blocks = [["title", title]];
    document.querySelectorAll("#story .story-card p").forEach(p => blocks.push(["body", text(p)]));
    blocks.push(["heading", "Scripture for reflection"]);
    document.querySelectorAll("#story .verse-card > *").forEach(n => n.textContent.split("\n").filter(line => line.trim()).forEach(line => blocks.push(["body", line.trim()])));
    blocks.push(["heading", "Reflection questions"]);
    document.querySelectorAll("#questions .question-card").forEach(q => {
      const h = q.querySelector("h3"), p = q.querySelector("p");
      if (h) blocks.push(["sub", text(h)]);
      if (p) p.textContent.split("\n").filter(line => line.trim()).forEach(line => blocks.push(["body", line.trim()]));
    });
    return { file: title, blocks };
  },
  async results() {
    const tab = document.querySelector('#bible [data-bible-panel="topic"]');
    const box = tab && !tab.hidden ? "#topic-results" : "#bible-results";
    const verses = [...document.querySelectorAll(`${box} .bible-verse`)];
    if (!verses.length) throw new Error("Search on the Bible page first, then download the verses shown.");
    const blocks = [["title", "My Bible verses"]];
    verses.forEach(v => blocks.push(["sub", text(v.querySelector("strong"))], ["body", text(v.querySelector("span"))]));
    blocks.push(["note", "Catholic Public Domain Version"]);
    return { file: "My Bible verses", blocks };
  }
};

/* ---------- writing the PDF ---------- */
const STYLES = {
  title: [20, "bold", 10], heading: [15, "bold", 8], sub: [12, "bold", 4], body: [12, "normal", 5], note: [9, "italic", 4]
};
// the built-in PDF fonts only know Western European characters
const clean = s => s.replace(/\u2212/g, "-").replace(/[\u2010\u2011]/g, "-")
  .replace(/[^\x20-\x7E\u00A0-\u00FF\u2018\u2019\u201C\u201D\u2013\u2014\u2026\u2022]/g, "");

async function makePdf({ file, blocks }) {
  const JsPDF = await loadPdfLibrary();
  const pdf = new JsPDF({ unit: "mm", format: "a4" });
  const left = 18, width = 174, bottom = 280;
  let y = 22;
  blocks.forEach(([style, value]) => {
    const [size, weight, gap] = STYLES[style];
    pdf.setFont("times", weight);
    pdf.setFontSize(size);
    const lines = pdf.splitTextToSize(clean(value), width);
    const step = size * 0.46;
    // keep a heading with the text under it
    if ((style === "heading" || style === "sub") && y + step * (lines.length + 3) > bottom) { pdf.addPage(); y = 22; }
    lines.forEach(line => {
      if (y > bottom) { pdf.addPage(); y = 22; }
      pdf.text(line, left, y);
      y += step;
    });
    y += gap * 0.6;
  });
  const pages = pdf.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    pdf.setPage(i);
    pdf.setFont("times", "italic");
    pdf.setFontSize(9);
    pdf.text(`St. Monica LK3C  •  ${i} of ${pages}`, 105, 290, { align: "center" });
  }
  pdf.save(`${file.replace(/[^\w\- ]+/g, "").trim() || "download"}.pdf`);
}

go.onclick = async () => {
  go.disabled = true;
  message.textContent = "Preparing your PDF…";
  try {
    await makePdf(await BUILD[what.value]());
    message.textContent = "Done. Check your Downloads.";
  } catch (error) {
    message.textContent = error.message;
  }
  go.disabled = false;
};
