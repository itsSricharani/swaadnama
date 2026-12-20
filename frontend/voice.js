sessionStorage.removeItem("voice");
sessionStorage.removeItem("voiceKey");

const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
const orb = $("orb");
let rec, recorder, stream, audio, listening = false;

function label() {
  $("hear").textContent = `Hear it in ${$("speaker").value.trim() || "their"}'s voice`;
}
$("speaker").oninput = label;

$("mic").onclick = async () => {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  } catch {
    return alert("Please allow the microphone.");
  }
  const chunks = [];
  recorder = new MediaRecorder(stream);
  recorder.ondataavailable = (e) => chunks.push(e.data);
  recorder.onstop = () => save(new Blob(chunks, { type: "audio/webm" }));
  recorder.start();
  listening = true;
  orb.hidden = false;
  $("text").value = "";
  $("subtitle").textContent = "Start speaking...";
  animate();
  listen();
};

function listen() {
  if (!Speech) return ($("subtitle").textContent = "Recording (subtitles need Chrome)");
  rec = new Speech();
  rec.lang = $("lang").value;
  rec.continuous = true;
  rec.interimResults = true;
  let failed = false;
  rec.onresult = (e) => {
    let live = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const words = e.results[i][0].transcript;
      if (e.results[i].isFinal) $("text").value += words + " ";
      live += words;
    }
    $("subtitle").textContent = live;
  };
  rec.onerror = (e) => {
    if (e.error === "no-speech") return;
    failed = true;
    $("subtitle").textContent = `Recording... the text will appear after you stop (${e.error})`;
  };
  rec.onend = () => { if (listening && !failed) rec.start(); };
  rec.start();
}

function animate() {
  const ctx = new AudioContext();
  const analyser = ctx.createAnalyser();
  analyser.fftSize = 256;
  ctx.createMediaStreamSource(stream).connect(analyser);
  const data = new Uint8Array(analyser.frequencyBinCount);
  (function frame() {
    if (!listening) return ctx.close();
    analyser.getByteFrequencyData(data);
    const level = data.reduce((a, b) => a + b, 0) / data.length / 128;
    orb.style.setProperty("--level", Math.min(level, 1));
    requestAnimationFrame(frame);
  })();
}

orb.onclick = () => {
  listening = false;
  orb.hidden = true;
  rec?.stop();
  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());
};

async function save(blob) {
  audio = blob;
  const reader = new FileReader();
  reader.onload = () => { try { sessionStorage.setItem("voice", reader.result); } catch {} };
  reader.readAsDataURL(blob);
  $("player").src = URL.createObjectURL(audio);
  $("voice").hidden = false;
  label();
  $("saved").textContent = "Saving recording...";
  try {
    const res = await fetch(`${API}/upload-url`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ext: "webm" }) });
    const { url, key } = await res.json();
    const put = await fetch(url, { method: "PUT", body: audio });
    if (!put.ok) throw new Error();
    sessionStorage.setItem("voiceKey", key);
    $("saved").textContent = "Saved to Amazon S3 (auto-deleted after 1 day)";
    await transcribe(key);
  } catch {
    $("saved").textContent = "Could not save online; playback still works here.";
  }
}

async function transcribe(key) {
  $("status").textContent = "Writing down what was said...";
  $("go").disabled = true;
  try {
    const res = await fetch(`${API}/transcribe`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, lang: $("lang").value }) });
    const data = await res.json();
    if (!res.ok) throw new Error();
    $("text").value = data.text;
    $("status").textContent = "Check the text, then press Make recipe.";
  } catch {
    $("status").textContent = "Could not transcribe. Please try again.";
  }
  $("go").disabled = false;
}