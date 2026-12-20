const $ = (id) => document.getElementById(id);
const round = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);
function add(parent, tag, text, cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.appendChild(el);
  return el;
}
let recipe = null;
try { recipe = JSON.parse(sessionStorage.getItem("recipe")); } catch {}

function render() {
  const servings = Number($("servings").value);
  const k = servings / recipe.servings;
  $("count").textContent = servings;
  $("ingredients").replaceChildren();
  recipe.ingredients.forEach((i, n) => {
    const li = add($("ingredients"), "li", "");
    li.style.setProperty("--i", n);
    add(li, "span", i.name, "name");
    const amt = add(li, "span", "", "amt");
    if (i.vague) add(amt, "s", `“${i.original}”`);
    add(amt, "strong", `${i.vague ? "~" : ""}${round(i.best_guess * k)} ${i.unit}`);
    if (i.vague) add(amt, "em", `${round(i.min * k)}–${round(i.max * k)} ${i.unit}`);
    if (i.vague) add(li, "small", i.reason);
    if (i.confidence === "low") add(li, "small", "Check this one by taste", "low");
  });
}

if (!recipe) {
  $("curtain").remove();
  $("by").textContent = "Nothing here yet";
  $("dish").textContent = "No recipe found";
  document.querySelector(".srv").hidden = true;
  document.querySelector(".cols").hidden = true;
} else {
  const who = (sessionStorage.getItem("speaker") || "").trim();
  document.title = `${recipe.dish} · Swaadnama`;
  $("by").textContent = who ? `${who}’s recipe` : "Your recipe";
  $("dish").textContent = recipe.dish;
  $("servings").max = Math.max(20, recipe.servings);
  $("servings").value = recipe.servings;
  recipe.steps.forEach((s) => add($("steps"), "li", s));
  $("ingredients").classList.add("reveal");
  render();
  $("servings").oninput = () => { $("ingredients").classList.remove("reveal"); render(); };
  const voice = sessionStorage.getItem("voice");
  if (voice) {
    $("player").src = voice;
    $("hear").textContent = `Hear it in ${who || "their"}’s voice`;
    $("voice").hidden = false;
  }
  setTimeout(() => $("curtain")?.remove(), 2600);
  const saved = sessionStorage.getItem("savedId");
  if (saved) {
    $("curtain").remove();
    document.body.classList.remove("done");
    $("msg").textContent = "From your library";
    $("remove").hidden = false;
  } else {
    lib("save", { recipe, speaker: who, audioKey: sessionStorage.getItem("voiceKey") || ""  }).then((r) => {
      sessionStorage.setItem("savedId", r.id);
      $("msg").textContent = "Saved to your library";
      $("remove").hidden = false;
    }).catch(() => { $("msg").textContent = "Could not save to the library."; });
    $("share").onclick = () => {
      const n = Number($("servings").value);
      const k = n / recipe.servings;
      const text = [
        `${recipe.dish}${who ? ` (${who}’s recipe)` : ""} · serves ${n}`, "",
        ...recipe.ingredients.map((i) => `• ${i.name}: ${i.vague ? "~" : ""}${round(i.best_guess * k)} ${i.unit}`), "",
        ...recipe.steps.map((s, i) => `${i + 1}. ${s}`), "", "Made with Swaadnama",
      ].join("\n");
      if (navigator.share) navigator.share({ title: recipe.dish, text }).catch(() => {});
      else open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
    };
    $("print").onclick = () => print();
  }
  $("remove").onclick = () => lib("delete", { id: sessionStorage.getItem("savedId") })
    .then(() => { sessionStorage.removeItem("savedId"); location.href = "library.html"; })
    .catch(() => { $("msg").textContent = "Could not remove it. Try again."; });
}