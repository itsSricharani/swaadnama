(() => {
  const section = document.getElementById("next");
  const board = document.getElementById("board");
  const notes = [...board.querySelectorAll(".note")];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  let front = 1;
  console.log("notes ready:", notes.length);

  section.addEventListener("pointermove", (e) => {
    for (const n of notes) {
      if (n.classList.contains("held")) continue;
      const box = n.getBoundingClientRect();
      const dx = (e.clientX - (box.left + box.width / 2)) / 300;
      n.style.setProperty("--s", `${clamp(dx, -1, 1) * 6}deg`);
    }
  });
  section.addEventListener("pointerleave", () =>
    notes.forEach((n) => n.style.setProperty("--s", "0deg")));

  notes.forEach((n) => {
    let grabX = 0, grabY = 0;
    n.addEventListener("pointerdown", (e) => {
      n.setPointerCapture(e.pointerId);
      const r = n.getBoundingClientRect();
      grabX = e.clientX - r.left;
      grabY = e.clientY - r.top;
      n.style.left = `${n.offsetLeft}px`;
      n.style.top = `${n.offsetTop}px`;
      n.style.zIndex = ++front;
      n.classList.add("held");
    });
    n.addEventListener("pointermove", (e) => {
      if (!n.classList.contains("held")) return;
      const b = board.getBoundingClientRect();
      n.style.left = `${clamp(e.clientX - b.left - grabX, 0, b.width - n.offsetWidth)}px`;
      n.style.top = `${clamp(e.clientY - b.top - grabY, 0, b.height - n.offsetHeight)}px`;
      n.style.setProperty("--s", `${clamp(e.movementX * 1.2, -14, 14)}deg`);
    });
    const drop = () => {
      n.classList.remove("held");
      n.style.setProperty("--s", "0deg");
    };
    n.addEventListener("pointerup", drop);
    n.addEventListener("pointercancel", drop);
  });
})();