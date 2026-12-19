const flower = "M40 24C26 2 54 2 40 24C54 46 26 46 40 24C18 10 18 38 40 24C62 10 62 38 40 24";
let kolam = "";
for (let i = 0; i < 12; i++) {
  const paths = ["M0 24Q20 6 40 24T80 24", "M0 24Q20 42 40 24T80 24"];
  if (i % 3 === 1) paths.push(flower);
  kolam += `<g transform="translate(${i * 80})" style="--d:${i * 0.18}s">` +
    paths.map((d) => `<path pathLength="1" d="${d}"/>`).join("") +
    `<circle cx="20" cy="24" r="2.5"/><circle cx="60" cy="24" r="2.5"/></g>`;
}
const band = `<svg viewBox="0 0 960 48" preserveAspectRatio="xMidYMid slice">${kolam}</svg>`;

document.body.insertAdjacentHTML("afterbegin",
  `<div id="intro">${band}<img src="images/logo.png" alt="Swaadnama">${band}</div>`);
const intro = document.getElementById("intro");
const reveal = () => {
  intro.classList.add("zoom");
  setTimeout(() => intro.remove(), 1300);
};
setTimeout(reveal, matchMedia("(prefers-reduced-motion: reduce)").matches ? 300 : 3600);
intro.onclick = reveal;
document.getElementById("foot-top").innerHTML = band;
document.getElementById("foot-bot").innerHTML = band;
