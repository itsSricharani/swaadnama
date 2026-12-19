const API = "https://3u9xfbh3of.execute-api.ap-southeast-2.amazonaws.com";
const $ = (id) => document.getElementById(id);
let recipe;

const round = (n) => (n >= 10 ? Math.round(n) : Math.round(n * 10) / 10);

function add(parent, tag, text, cls = "") {
  const el = document.createElement(tag);
  el.textContent = text;
  el.className = cls;
  parent.appendChild(el);
  return el;
}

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

$("go").onclick = async () => {
  $("go").disabled = true;
  $("card").hidden = true;
  $("status").textContent = "Measuring the andaaz...";
  try {
    const res = await fetch(`${API}/recipe`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: $("text").value }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || data.message);
    recipe = data;
    sessionStorage.setItem("recipe", JSON.stringify(data));
    sessionStorage.removeItem("savedId");
    sessionStorage.setItem("speaker", $("speaker").value.trim());
    $("status").textContent = "Recipe ready, opening it...";
    location.href = "recipe.html";
    return;
    $("dish").textContent = recipe.dish;
    $("servings").max = Math.max(20, recipe.servings);
    $("servings").value = recipe.servings;
    $("steps").replaceChildren();
    recipe.steps.forEach((s) => add($("steps"), "li", s));
    render();
    [...$("ingredients").children].forEach((li, n) => li.style.setProperty("--i", n));
    $("ingredients").classList.add("reveal");
    $("card").hidden = false;
    $("status").textContent = "";
  } catch (e) {
    $("status").textContent = `Something went wrong: ${e.message}`;
  } finally {
    $("go").disabled = false;
  }
};

$("servings").oninput = () => { $("ingredients").classList.remove("reveal"); render(); };