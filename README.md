<p align="center">
  <img src="assets/emblem.png" alt="Arise and Evangelize — St. Monica LK3C emblem" width="160" height="160">
</p>

<h1 align="center">St. Monica LK3C — Bible Study</h1>

<p align="center">
  Faith. Reflection. Conversation.<br>
  A web space for the St. Monica Catholic community at Lower Kabete Campus, University of Nairobi.
</p>

---

## About

St. Monica LK3C Bible Study is a lightweight website where members can read the
weekly Bible study story, reflect on discussion questions, pray together and
chat with the community.

## Features

- **Member accounts:** sign up with a phone number and password, and choose a
  Bible study group.
- **Holy Bible:** read all 73 books, search names and words, and explore topics
  (Catholic Public Domain Version, from scrollmapper/bible_databases).
- **Weekly story:** a real-life story paired with Scripture for reflection.
- **Reflection questions:** prompts for group discussion.
- **Prayer Room:** Rosary, Way of the Cross and other Catholic prayers, with filters, search and a full-screen reader.
- **Website support:** an M-Pesa prompt page, switched on once the server in
  [`server/`](server/README.md) is deployed.
- **Public chat:** a real-time community conversation with replies and reactions.
- **Bible study groups:** live member counts for each group.
- **Admin editor:** admins can update the weekly story, verses and questions.
- **Guided weekly flow:** Read → Reflect → Discuss, with a reading-progress bar.
- **Installable:** add it to a phone or computer; Bible and prayers work offline once saved.
- **Separate pages:** back, forward, home and breadcrumbs; a tab bar on phones.

## Tech stack

| Layer | Tools |
| --- | --- |
| Frontend | HTML, CSS, vanilla JavaScript (ES modules) |
| Icons | [Lucide](https://lucide.dev) (in `vendor/`) |
| Fonts | Sora, Manrope and Cormorant Garamond (in `fonts/`, SIL Open Font License) |
| Backend | [Firebase](https://firebase.google.com) Authentication and Cloud Firestore |

A static site with no `npm install`; one small Python script assembles the pages.

## Project structure

```
Bible-study/
├── src/pages/          # the content of each page: edit these
├── src/sw.js           # service worker template (offline + install)
├── tools/build.py      # shared header/navigation; builds the pages below
├── index.html          # front page with sign-in (built)
├── home.html, bible.html, study.html, …  # one page per section (built)
├── app.css             # design system
├── app.js              # back/forward, menu, install
├── script.js           # Firebase, sign-in, chat, admin
├── bible/              # Bible reader, search, topics and text
└── manifest.webmanifest, icons/, sw.js
```

After editing anything in `src/` or `tools/build.py`, run `python3 tools/build.py`
and commit the built files too.

## Running locally

The site uses ES modules, so serve it over HTTP instead of opening the file directly:

```bash
git clone https://github.com/kenya-tech/Bible-study.git
cd Bible-study

# any static server works, for example:
python3 -m http.server 8080
# or
npx serve .
```

Then open <http://localhost:8080>.

> **Note:** Sign-in and chat use the project's live Firebase backend, so any
> account you create locally is a real account.

## Releasing an update

Change `VERSION` in `tools/build.py`, run `python3 tools/build.py`, and commit.
Open pages check `version.json` and reload themselves when the version changes.

## Contributing

1. Create a branch: `git checkout -b feature/your-change`
2. Make your changes and check them on both mobile and desktop.
3. Commit with a clear message and open a pull request against `main`.

Please keep the site dependency-free (no build tools) and keep the
`id` attributes that `script.js` relies on (e.g. `membership-form`,
`member-group`, `chat-messages`) when changing the markup.

---

<p align="center"><em>Read. Reflect. Pray. Connect.</em></p>
