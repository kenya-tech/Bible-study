#!/usr/bin/env python3
"""Builds the site's pages from src/pages/*.html and one shared layout.

Edit a page in src/pages/, then run:  python3 tools/build.py
To publish a release, change VERSION first. No packages are needed.
"""
import pathlib

VERSION = "2027.01.02-1"
ROOT = pathlib.Path(__file__).resolve().parent.parent

# key: (file, short name, page title, needs sign-in, extra scripts)
PAGES = {
    "home": ("home.html", "Home", "Home", True, []),
    "bible": ("bible.html", "Bible", "Bible Library", True, ["bible/bible.js", "download.js"]),
    "study": ("study.html", "Study", "Bible Study", True, ["bible/bible.js", "download.js"]),
    "reflections": ("reflections.html", "Reflections", "Reflections", True, []),
    "prayers": ("prayers.html", "Prayer", "Prayer Room", True, ["prayers.js", "download.js"]),
    "community": ("community.html", "Community", "Community", True, []),
    "chat": ("chat.html", "Chat", "Live Chat", True, []),
    "support": ("support.html", "Support", "Support this website", True, ["donate.js"]),
    "account": ("account.html", "Account", "Account", False, []),
}
NAV = ["bible", "study", "reflections", "prayers", "community", "chat"]
TABS = [("home", "house"), ("bible", "book"), ("study", "book-open"), ("prayers", "hand-heart")]
MORE = [("reflections", "sparkles"), ("community", "users"), ("chat", "messages-square"),
        ("support", "heart"), ("account", "circle-user-round")]
FONTS = ("https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700"
         "&family=Playfair+Display:ital,wght@0,500;0,600;1,500&display=swap")


def head(title, styles):
    css = "".join(f'\n    <link rel="stylesheet" href="{s}?v={VERSION}">' for s in styles)
    return f'''<!DOCTYPE html>
<!-- Built by tools/build.py from src/pages. Do not edit by hand. -->
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#0c0716">
    <meta name="app-version" content="{VERSION}">
    <meta name="description" content="St. Monica LK3C: Scripture, study, prayer and community at Lower Kabete Campus.">
    <title>{title}</title>
    <link rel="manifest" href="manifest.webmanifest">
    <link rel="icon" type="image/png" href="icons/icon-192.png">
    <link rel="apple-touch-icon" href="icons/apple-180.png">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link rel="stylesheet" href="{FONTS}">{css}
</head>'''


def scripts(names):
    out = [f'    <script src="vendor/lucide.min.js"></script>',
           f'    <script src="modern.js?v={VERSION}" defer></script>']
    out += [f'    <script type="module" src="{n}?v={VERSION}"></script>' for n in names]
    return "\n".join(out)


def link(key, icon="", current=""):
    file, short = PAGES[key][:2]
    mark = ' aria-current="page"' if key == current else ""
    glyph = f'<i data-lucide="{icon}"></i>' if icon else ""
    return f'<a href="{file}" data-nav="{key}"{mark}>{glyph}<span>{short}</span></a>'


def page(key):
    file, short, title, protected, extra = PAGES[key]
    body = (ROOT / "src/pages" / f"{key}.html").read_text()
    crumbs = '<a href="home.html">Home</a>' + ("" if key == "home" else f'<i>/</i><span aria-current="page">{title}</span>')
    styles = ["app.css"]
    if key == "account":
        styles.append("auth.css")
    if key in ("bible", "study"):
        styles.append("bible/bible.css")
    # Signed-out visitors to a members' page see the splash, not the content.
    guard = f'''    <script>
        try {{
            if ({"true" if protected else "false"} ? !localStorage.getItem("stmonica-signed-in") : localStorage.getItem("stmonica-signed-in")) {{
                document.documentElement.classList.add("auth-pending");
                setTimeout(function () {{ document.documentElement.classList.remove("auth-pending"); }}, 8000);
            }}
        }} catch (e) {{}}
    </script>'''
    more = "".join(link(k, i, key) for k, i in MORE)
    tabs = "".join(link(k, i, key) for k, i in TABS)
    names = ["script.js", "app.js", *extra]
    return f'''{head(f"{title} | St. Monica LK3C", styles)}
<body class="page-{key}" data-page="{key}" data-section="{key}"{' data-protected' if protected else ''}>
{guard}
    <div class="app-splash" aria-hidden="true"><img src="assets/emblem.png" alt="" width="120" height="120"></div>

    <header class="top">
        <a class="brand" href="home.html"><img src="assets/emblem.png" alt="" width="38" height="38"><span>St. Monica LK3C</span></a>
        <nav class="top-nav" aria-label="Sections">{"".join(link(k, current=key) for k in NAV)}</nav>
        <a class="account-link" href="account.html" aria-label="Account"><i data-lucide="circle-user-round"></i></a>
    </header>

    <div class="trail">
        <button type="button" data-go="back" aria-label="Back"><i data-lucide="arrow-left"></i></button>
        <button type="button" data-go="forward" aria-label="Forward"><i data-lucide="arrow-right"></i></button>
        <a href="home.html" aria-label="Home"><i data-lucide="house"></i></a>
        <nav class="crumbs" aria-label="Breadcrumb">{crumbs}</nav>
    </div>
    <div class="read-progress" aria-hidden="true"><span></span></div>

    <main>
        <h1 class="visually-hidden">{title}</h1>
{body}
    </main>

    <div class="more-sheet" id="more-sheet" hidden>{more}</div>
    <nav class="tabs" aria-label="Main">{tabs}<button type="button" id="more-button" aria-expanded="false" aria-controls="more-sheet"><i data-lucide="menu"></i><span>More</span></button></nav>

{scripts(names)}
</body>
</html>
'''


def landing():
    return f'''{head("St. Monica LK3C", ["app.css"])}
<body class="page-landing">
    <script>
        // Addresses from the old one-page site still work.
        (function () {{
            var old = {{ bible: "bible.html", story: "study.html", questions: "study.html#questions", prayers: "prayers.html",
                        "public-chat": "chat.html", membership: "account.html", give: "support.html" }};
            if (/[?&]testgiving/.test(location.search)) location.replace("support.html?testgiving");
            else if (old[location.hash.slice(1)]) location.replace(old[location.hash.slice(1)]);
        }})();
    </script>
    <main class="lp">
        <canvas class="lp-sky" aria-hidden="true"></canvas>
        <div class="lp-emblem">
            <span class="lp-ring lp-ring-1" aria-hidden="true"></span>
            <span class="lp-ring lp-ring-2" aria-hidden="true"></span>
            <span class="lp-disc"><img src="assets/emblem.png" alt="St. Monica LK3C emblem" width="150" height="150"></span>
        </div>
        <p class="lp-kicker">St. Monica LK3C</p>
        <h1>Come and grow<br>in the Word.</h1>
        <p class="lp-verse">“Your word is a lamp to my feet.” <small>Psalm 119:105</small></p>
        <a class="lp-enter" href="home.html">Enter</a>
    </main>
{scripts(["app.js", "landing.js"])}
</body>
</html>
'''


def main():
    (ROOT / "index.html").write_text(landing())
    for key, values in PAGES.items():
        (ROOT / values[0]).write_text(page(key))
    (ROOT / "version.json").write_text('{\n  "version": "%s"\n}\n' % VERSION)
    sw = (ROOT / "src/sw.js").read_text()
    files = ["./", "index.html", *[v[0] for v in PAGES.values()]]
    files += [f"{n}?v={VERSION}" for n in ["app.css", "auth.css", "bible/bible.css", "modern.js", "script.js", "app.js",
                                          "landing.js", "bible/bible.js", "prayers.js", "donate.js", "download.js"]]
    files += ["bible/topics.js", "vendor/lucide.min.js", "vendor/jspdf.umd.min.js", "assets/emblem.png",
              "manifest.webmanifest", "icons/icon-192.png"]
    listing = ",\n  ".join(f'"{f}"' for f in files)
    (ROOT / "sw.js").write_text(sw.replace("__VERSION__", VERSION).replace("__FILES__", listing))
    print("built", len(PAGES) + 1, "pages, version", VERSION)


if __name__ == "__main__":
    main()
