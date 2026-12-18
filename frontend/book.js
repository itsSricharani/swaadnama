(() => {
  const next = document.getElementById("next");
  const stage = document.getElementById("stage");
  const book = document.getElementById("book");
  const cover = book.querySelector(".cover");
  const foot = document.getElementById("foot");
  const hint = document.querySelector(".hint");
  const notes = [...document.querySelectorAll(".note")];
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);

  const make = (cls) => {
    const d = document.createElement("div");
    d.className = `leaf ${cls}`;
    d.innerHTML = '<div class="face"></div><div class="face back"></div>';
    book.insertBefore(d, cover);
  };
  for (let i = 0; i < 5; i++) make("blank");
  make("end");
  const leaves = [...book.querySelectorAll(".leaf")];
  const M = leaves.length;
  let waiting = false;

  function update() {
    waiting = false;
    const q = clamp((scrollY - next.offsetTop) / (next.offsetHeight - innerHeight));
    notes.forEach((n, i) => {
      const f = clamp((q - 0.14 - i * 0.012) / 0.16);
      n.style.setProperty("--fall", f * f);
      n.classList.toggle("gone", f > 0);
    });
    hint.style.opacity = 0.6 * (1 - clamp(q * 8));

    const open = ease(clamp((q - 0.46) / 0.12));
    cover.style.transform = `translateZ(${open > 0.5 ? 1 : 12}px) rotateY(${-180 * open}deg)`;
    leaves.forEach((leaf, i) => {
      const t = ease(clamp((q - 0.66 - i * 0.02) / 0.07));
      leaf.style.transform = `translateZ(${t > 0.5 ? 3 + i : 3 + M - i}px) rotateY(${-180 * t}deg)`;
    });
    stage.style.setProperty("--b", ease(clamp((q - 0.3) / 0.15)));
    stage.style.setProperty("--o", open + ease(clamp((q - 0.66) / 0.19)));

    const top = foot.getBoundingClientRect().top;
    foot.style.setProperty("--fc", clamp((top - (innerHeight - foot.offsetHeight)) / (innerHeight * 0.4)));
  }
  addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
})();