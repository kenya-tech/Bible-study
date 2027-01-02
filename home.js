// Home: greeting, date, today's mysteries, and tiles that light up under the pointer.
const now = new Date();
const hour = now.getHours();
document.getElementById("hero-greeting").textContent = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
document.getElementById("hero-date").textContent = now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
// Sunday to Saturday
const mysteries = ["Glorious", "Joyful", "Sorrowful", "Glorious", "Luminous", "Sorrowful", "Joyful"];
document.getElementById("hero-rosary").textContent = `${mysteries[now.getDay()]} Mysteries`;

if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
  document.querySelectorAll(".tile").forEach(tile => {
    tile.addEventListener("pointermove", e => {
      const box = tile.getBoundingClientRect();
      tile.style.setProperty("--x", `${e.clientX - box.left}px`);
      tile.style.setProperty("--y", `${e.clientY - box.top}px`);
    });
  });
}
