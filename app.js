// Shared by every page: back/forward, the "More" menu, installing and offline use.
const $ = selector => document.querySelector(selector);

document.querySelectorAll("[data-go]").forEach(button => {
  button.onclick = () => (button.dataset.go === "back" ? history.back() : history.forward());
});
// Grey out the arrows when the browser can tell us there is nowhere to go.
function arrows() {
  if (!window.navigation) return;
  const back = $('[data-go="back"]'), forward = $('[data-go="forward"]');
  if (back) back.disabled = !navigation.canGoBack;
  if (forward) forward.disabled = !navigation.canGoForward;
}
arrows();
addEventListener("pageshow", arrows);

const more = $("#more-button"), sheet = $("#more-sheet");
if (more) {
  const set = open => { sheet.hidden = !open; more.setAttribute("aria-expanded", String(open)); };
  more.onclick = () => set(sheet.hidden);
  document.addEventListener("click", e => { if (!sheet.contains(e.target) && !more.contains(e.target)) set(false); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") set(false); });
}

/* ---------- install ---------- */
if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});

const button = $(".install-button"), help = $(".install-help");
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
const apple = /iphone|ipad|ipod/i.test(navigator.userAgent);
let offer = null;

if (button && !installed) {
  button.hidden = false;
  button.onclick = async () => {
    if (offer) {
      offer.prompt();
      const { outcome } = await offer.userChoice;
      offer = null;
      if (outcome === "accepted") button.hidden = true;
      return;
    }
    help.hidden = false;
    help.textContent = apple
      ? "On iPhone or iPad: tap Share, then “Add to Home Screen”."
      : "Open your browser’s menu and choose “Install app” or “Add to Home screen”.";
  };
}
addEventListener("beforeinstallprompt", event => { event.preventDefault(); offer = event; });
// Save the whole Bible for offline reading once the app is installed or opened.
const saveBible = () => navigator.serviceWorker?.ready.then(() => fetch("bible/cpdv.json?v=1")).catch(() => {});
addEventListener("appinstalled", saveBible);
if (installed) saveBible();
