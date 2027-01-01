// Landing page: rising points of light, and an emblem that leans towards the pointer.
const home = document.getElementById("home");
const stage = home.querySelector(".lp");
const canvas = home.querySelector(".lp-sky");
const emblem = home.querySelector(".lp-emblem");
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const ctx = canvas.getContext("2d");
let dots = [], width = 0, height = 0, frame = 0;

function resize() {
  width = stage.clientWidth;
  height = stage.clientHeight;
  if (!width || !height) return;
  const ratio = Math.min(devicePixelRatio || 1, 2);
  canvas.width = width * ratio;
  canvas.height = height * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  dots = Array.from({ length: Math.min(90, Math.round(width * height / 9000)) }, () => ({
    x: Math.random() * width, y: Math.random() * height,
    r: Math.random() * 1.6 + .4, v: Math.random() * .25 + .08, drift: Math.random() * .2 - .1
  }));
}

function draw() {
  ctx.clearRect(0, 0, width, height);
  dots.forEach((d, i) => {
    d.y -= d.v;
    d.x += d.drift;
    if (d.y < -5) { d.y = height + 5; d.x = Math.random() * width; }
    ctx.fillStyle = "rgba(255, 232, 180, .8)";
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
    // join near neighbours into constellations
    for (let j = i + 1; j < dots.length; j++) {
      const gap = Math.hypot(d.x - dots[j].x, d.y - dots[j].y);
      if (gap < 80) {
        ctx.strokeStyle = `rgba(190, 150, 230, ${(1 - gap / 80) * .25})`;
        ctx.beginPath();
        ctx.moveTo(d.x, d.y);
        ctx.lineTo(dots[j].x, dots[j].y);
        ctx.stroke();
      }
    }
  });
  frame = still ? 0 : requestAnimationFrame(draw);
}

// only animate while the landing page is on screen
new ResizeObserver(() => {
  cancelAnimationFrame(frame);
  frame = 0;
  resize();
  if (width && height) draw();
}).observe(stage);

if (!still) {
  stage.addEventListener("pointermove", e => {
    emblem.style.setProperty("--ry", `${(e.clientX / innerWidth - .5) * 24}deg`);
    emblem.style.setProperty("--rx", `${(.5 - e.clientY / innerHeight) * 24}deg`);
  });
  // once the entrance finishes, let the pointer tilt take over
  emblem.addEventListener("animationend", e => { if (e.target === emblem) emblem.style.animation = "none"; });
}
