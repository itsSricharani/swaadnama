const API = "https://3u9xfbh3of.execute-api.ap-southeast-2.amazonaws.com";
const OWNER = (() => {
  let id = localStorage.getItem("owner");
  if (!id) { id = crypto.randomUUID(); localStorage.setItem("owner", id); }
  return id;
})();
async function lib(path, body) {
  const res = await fetch(`${API}/library/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ owner: OWNER, ...body }),
  });
  if (!res.ok) throw new Error("library");
  return res.json();
}