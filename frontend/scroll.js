
history.scrollRestoration = "manual";
scrollTo(0, 0);


const root = document.documentElement;
const title = document.getElementById("title");
const cue = document.getElementById("cue");
title.innerHTML = [..."swaadnama"].map((c) => `<span>${c}</span>`).join("");
const letters = [...title.children];
const start = [0.35, 0.1, 0.5, 0.4, 0.15, 0.55, 0.12, 0.45, 0.3];
const spin = [-14, 10, -8, 16, -12, 9, -18, 12, -6];
const clamp = (v) => Math.min(1, Math.max(0, v));
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
let target = scrollY, now = scrollY, past = false;


addEventListener("scroll", () => (target = scrollY), { passive: true });

function frame() {
  now += (target - now) * (reduce ? 1 : 0.14);
  if (Math.abs(target - now) < 0.1) now = target;
  const H = innerHeight;
  const p = clamp(now / (H * 0.9));
  root.style.setProperty("--p", p.toFixed(4));
  root.style.setProperty("--c", clamp((1.75 * H - now) / (0.75 * H)).toFixed(4));
  letters.forEach((el, i) => {
    const t = clamp((p - start[i]) / 0.3);
    el.style.transform = `translate3d(0, ${t * t * 120}vh, 0) rotate(${spin[i] * t}deg)`;
    el.style.filter = t ? `blur(${t * 10}px)` : "none";
    el.style.opacity = 1 - t * 0.7;
  });
  const done = now > H * 0.95;
  if (done !== past) {
    cue.classList.toggle("dark", done);
    document.getElementById("cook").classList.toggle("dark", done);
    past = done;
    cue.textContent = done ? "Get cooking →" : "Scroll ↓";
    cue.href = done ? "app.html" : "#next";
  }
  requestAnimationFrame(frame);
}
frame();