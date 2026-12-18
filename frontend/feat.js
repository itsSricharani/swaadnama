(() => {
  const feat = document.getElementById("feat");
  const panel = document.getElementById("panel");
  const track = document.getElementById("ftrack");
  const clamp = (v) => Math.min(1, Math.max(0, v));
  const ease = (t) => t * t * (3 - 2 * t);
  let waiting = false;

  function update() {
    waiting = false;
    const q = clamp(scrollY / (feat.offsetHeight - innerHeight) - feat.offsetTop / (feat.offsetHeight - innerHeight));
    const run = Math.max(0, track.scrollWidth - innerWidth);
    panel.style.setProperty("--x", 1 - ease(clamp(q / 0.16)));
    panel.style.setProperty("--k", 1 - ease(clamp((q - 0.16) / 0.12)));
    track.style.transform = `translate3d(${-run * ease(clamp((q - 0.3) / 0.55))}px, 0, 0)`;
  }
  addEventListener("scroll", () => { if (!waiting) { waiting = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update);
  update();
})();