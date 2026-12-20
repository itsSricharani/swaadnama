const COLORS = ["#a0472a", "#3a2412", "#5c6b3a", "#8a5a35", "#6b2d2d", "#3f4f2a"];
const box = document.getElementById("shelves");
const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
let items = [];

function book(item) {
  const h = hash(item.id);
  const b = document.createElement("button");
  b.className = "book";
  b.style.setProperty("--c", COLORS[h % COLORS.length]);
  b.style.setProperty("--h", `${11 + ((h >> 3) % 5)}rem`);
  b.style.setProperty("--w", `${3.4 + ((h >> 5) % 3) * 0.5}rem`);
  b.setAttribute("aria-label", `Open ${item.recipe.dish}`);
  const title = document.createElement("span");
  title.textContent = item.recipe.dish;
  b.append(title);
  b.onclick = () => {
    sessionStorage.setItem("recipe", JSON.stringify(item.recipe));
    sessionStorage.setItem("speaker", item.speaker || "");
    sessionStorage.setItem("savedId", item.id);
    if (item.audio) sessionStorage.setItem("voice", item.audio); else sessionStorage.removeItem("voice");
    location.href = "recipe.html";
  };
  return b;
}

function draw() {
  box.replaceChildren();
  const per = Math.max(3, Math.floor(Math.min(innerWidth - 40, 960) / 78));
  const rows = Math.max(2, Math.ceil(items.length / per));
  for (let r = 0; r < rows; r++) {
    const shelf = document.createElement("div");
    shelf.className = "shelf";
    items.slice(r * per, r * per + per).forEach((it) => shelf.append(book(it)));
    box.append(shelf);
  }
  document.getElementById("empty").hidden = items.length > 0;
}

box.textContent = "Dusting the shelves...";
lib("list", {}).then((d) => { items = d.items; draw(); })
  .catch(() => { box.textContent = "Could not open the library. Please refresh."; });
addEventListener("resize", () => { if (items.length) draw(); });