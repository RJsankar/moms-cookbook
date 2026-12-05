{
const C = window.COOKBOOK_CONFIG;
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cookOf = id => C.cooks.find(c => c.id === id) || { id, ta: id, en: "", colour: "#888" };
const lines = t => String(t || "").split(/\n+/).map(s => s.trim()).filter(Boolean);
const fmtDate = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const baseUrl = () => C.publicUrl || location.href.split("#")[0];
const playUrl = id => baseUrl() + "#play-" + id;
const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) {} return v; };

const ICON = {
  mic: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/><path d="M12 18v4" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>',
  tick: '<svg viewBox="0 0 24 24" width="60" height="60" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>'
};

// ================= Amma's screen: record =================
let rec = null; // the recording in progress

function viewRecord(note) {
  const chosen = store("cook");
  app.innerHTML = `
    <div class="top"><span class="brand">${esc(C.bookTitle)}</span></div>
    <h1>யார் சமைக்கிறீர்கள்?<span class="en">Who is cooking?</span></h1>
    <div class="who">${C.cooks.map(c => `
      <button type="button" data-cook="${esc(c.id)}" aria-pressed="${c.id === chosen}">
        ${c.photo ? `<img class="dot" src="${esc(c.photo)}" alt="">` : `<span class="dot" style="background:${esc(c.colour)}">${esc(c.ta.slice(0, 1))}</span>`}
        ${esc(c.ta)}<span class="en">${esc(c.en)}</span>
      </button>`).join("")}</div>
    ${note ? `<p class="msg">${note}</p>` : ""}
    <div class="stage">
      <button type="button" class="rec" id="recBtn" ${chosen ? "" : "disabled"}>
        ${ICON.mic}<span>பேசத் தொடங்கு</span><span class="en">Start speaking</span>
      </button>
      <p class="hint">${chosen ? "முதலில் உணவின் பெயர் சொல்லுங்கள். பிறகு தேவையான பொருட்கள், பிறகு எப்படி செய்வது." : "மேலே உங்கள் பெயரைத் தொடுங்கள்.<br>Tap your name above first."}</p>
    </div>
    <a class="footer-link" href="#recipes">For RJ: recipes and book</a>`;
  app.querySelectorAll(".who button").forEach(b => b.onclick = () => { store("cook", b.dataset.cook); viewRecord(); });
  const btn = document.getElementById("recBtn");
  if (btn) btn.onclick = startRecording;
  Store.syncPending().catch(() => {});
}

function pickMime() {
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"])
    if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
  return "";
}

async function startRecording() {
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    return viewRecord("மைக் அனுமதி தேவை. Please allow the microphone, then tap again.");
  }
  const mime = pickMime();
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  rec = { stream, mr, chunks: [], start: Date.now(), finals: [], partial: "", sr: null, on: true };
  mr.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
  mr.start(1000);

  app.innerHTML = `
    <div class="stage" style="margin-top:8vh">
      <h1>கேட்கிறேன்…<span class="en">Listening. Speak slowly.</span></h1>
      <p class="timer" id="timer">0:00</p>
      <button type="button" class="rec on" id="stopBtn"><span class="sq"></span><span>முடிந்தது</span><span class="en">Done</span></button>
      <p class="live" id="live"></p>
    </div>`;
  document.getElementById("stopBtn").onclick = stopRecording;

  // keep the screen awake during long recipes
  try { rec.lock = await navigator.wakeLock.request("screen"); } catch (e) {}

  // ring that grows with her voice, so she can see it is hearing her
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    const an = ac.createAnalyser(); an.fftSize = 512;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.fftSize), btn = document.getElementById("stopBtn");
    rec.ac = ac;
    const tick = () => {
      if (!rec || !rec.on) return;
      an.getByteTimeDomainData(buf);
      let m = 0; for (const v of buf) m = Math.max(m, Math.abs(v - 128));
      btn.style.setProperty("--lvl", Math.min(1, m / 60).toFixed(2));
      requestAnimationFrame(tick);
    };
    tick();
  } catch (e) {}

  rec.timer = setInterval(() => {
    const s = Math.floor((Date.now() - rec.start) / 1000);
    document.getElementById("timer").textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }, 500);

  startSpeech();
}

// Best-effort live transcript using the phone's own speech recognition (free, Chrome on Android
// supports Tamil). The audio recording is what matters; the transcript is only a head start.
function startSpeech() {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR || !rec) return;
  const sr = new SR();
  sr.lang = C.speechLang; sr.continuous = true; sr.interimResults = true;
  sr.onresult = e => {
    let partial = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript.trim();
      if (e.results[i].isFinal) { if (t) rec.finals.push(t); } else partial += " " + t;
    }
    rec.partial = partial.trim();
    const live = document.getElementById("live");
    if (live) live.textContent = (rec.finals.slice(-2).join(" ") + " " + rec.partial).trim();
  };
  sr.onerror = e => { if (["not-allowed", "service-not-allowed", "audio-capture"].includes(e.error)) rec && (rec.noSpeech = true); };
  sr.onend = () => { if (rec && rec.on && !rec.noSpeech) setTimeout(() => { try { rec && rec.on && sr.start(); } catch (e) {} }, 250); };
  try { sr.start(); rec.sr = sr; } catch (e) {}
}

async function stopRecording() {
  if (!rec) return;
  const r = rec; r.on = false;
  clearInterval(r.timer);
  try { r.sr && r.sr.stop(); } catch (e) {}
  try { r.lock && r.lock.release(); } catch (e) {}
  try { r.ac && r.ac.close(); } catch (e) {}
  await new Promise(res => { r.mr.onstop = res; r.mr.stop(); });
  r.stream.getTracks().forEach(t => t.stop());
  rec = null;
  const secs = (Date.now() - r.start) / 1000;
  if (secs < 2) return viewRecord("மிகக் குறைவு. மீண்டும் முயற்சிக்கவும். That was too short, please try again.");

  app.innerHTML = `<p class="loading">சேமிக்கிறது… Saving…</p>`;
  const blob = new Blob(r.chunks, { type: r.mr.mimeType || "audio/webm" });
  const transcript = (r.finals.join("\n") + (r.partial ? "\n" + r.partial : "")).trim();
  let saved;
  try { saved = await Store.saveRecording({ cook: store("cook"), blob, transcript }); }
  catch (e) { return viewRecord("சேமிக்க முடியவில்லை. Could not save: " + esc(e.message)); }
  viewDone(saved);
}

async function viewDone(saved) {
  const waiting = await Store.pendingCount();
  app.innerHTML = `
    <div class="done">
      <div class="tick">${ICON.tick}</div>
      <h1>சேமிக்கப்பட்டது. நன்றி!<span class="en">Saved. Thank you!</span></h1>
      ${waiting ? `<p class="msg">இணையம் வந்ததும் அனுப்பப்படும். It will be sent when the internet is back.</p>` : ""}
      <audio id="back" src="${esc(await Store.mediaUrl(saved.audio))}" preload="metadata"></audio>
      <div class="stack-btns">
        <button type="button" class="ghost" id="listen">${ICON.play.replace('fill="#fff"', 'fill="currentColor" width="28"')} கேளுங்கள் · Listen</button>
        <button type="button" id="again">இன்னொரு சமையல் · Record another</button>
      </div>
    </div>`;
  const a = document.getElementById("back"), l = document.getElementById("listen");
  l.onclick = () => { a.paused ? a.play().catch(() => {}) : a.pause(); };
  document.getElementById("again").onclick = () => viewRecord();
}

// ================= RJ's screens =================
async function viewList() {
  app.innerHTML = `<p class="loading">Loading recipes…</p>`;
  let all, err = "";
  try { all = await Store.list(); } catch (e) { all = []; err = e.message; }
  const thumbs = await Promise.all(all.map(r => Store.mediaUrl(r.photo).catch(() => null)));
  const ready = all.filter(r => r.ready).length;
  app.innerHTML = `
    <div class="bar no-print"><a class="btn ghost small-btn" href="#record">Back to recording</a></div>
    <h1>Recipes<span class="en">${all.length} recorded, ${ready} ready for the book</span></h1>
    ${Store.online ? "" : `<p class="msg">Trying-out mode: recordings are kept on this device only. To collect from the moms' phones, set up online storage (see README).</p>`}
    ${err ? `<p class="msg">Could not reach online storage: ${esc(err)}</p>` : ""}
    <div class="bar"><a class="btn" href="#book">Open the book</a></div>
    <div class="list">${all.length ? all.map((r, i) => {
      const c = cookOf(r.cook);
      return `<a class="item" href="#edit-${esc(r.id)}">
        ${thumbs[i] ? `<img class="thumb" src="${esc(thumbs[i])}" alt="">` : `<span class="thumb" style="background:${esc(c.colour)}"></span>`}
        <span><b>${esc(r.title || "Not named yet")}</b><small>${esc(c.ta)} · ${fmtDate(r.createdAt)}${r.synced === false && Store.online ? " · waiting to upload" : ""}</small></span>
        <span class="chip ${r.ready ? "ok" : ""}">${r.ready ? "In book" : "To review"}</span></a>`;
    }).join("") : `<p class="muted">No recordings yet. Go back and press the red button to record the first one.</p>`}</div>`;
}

async function viewEdit(id) {
  app.innerHTML = `<p class="loading">Loading…</p>`;
  const r = await Store.get(id);
  if (!r) { app.innerHTML = `<p class="msg">This recipe was not found.</p><a class="btn" href="#recipes">All recipes</a>`; return; }
  const audio = await Store.mediaUrl(r.audio), photo = await Store.mediaUrl(r.photo);
  app.innerHTML = `
    <div class="bar"><a class="btn ghost small-btn" href="#recipes">All recipes</a><span class="grow"></span>
      <a class="btn ghost small-btn" href="#play-${esc(r.id)}">QR page</a></div>
    <h1>${esc(r.title || "Review recipe")}<span class="en">Recorded ${fmtDate(r.createdAt)}</span></h1>
    <label>Her recording</label>
    <audio controls preload="metadata" src="${esc(audio || "")}"></audio>
    <div class="row"><a class="btn ghost small-btn" href="${esc(audio || "")}" download="recipe-${esc(r.id)}">Download audio</a></div>

    <label for="tr">What the phone heard <span class="en">(rough draft; use it to fill the boxes below)</span></label>
    <textarea id="tr">${esc(r.transcript)}</textarea>
    ${r.transcript ? "" : `<p class="muted" style="font-size:16px">The phone did not catch any words. Listen to the recording and type the recipe below.</p>`}

    <label for="ti">Dish name <span class="en">உணவின் பெயர்</span></label>
    <input type="text" id="ti" value="${esc(r.title)}">
    <label for="ck">Whose recipe</label>
    <select id="ck">${C.cooks.map(c => `<option value="${esc(c.id)}" ${c.id === r.cook ? "selected" : ""}>${esc(c.ta)} (${esc(c.en)})</option>`).join("")}</select>
    <label for="ing">Ingredients <span class="en">one per line</span></label>
    <textarea id="ing" placeholder="துவரம் பருப்பு - 1 கப்&#10;Tamarind - small lemon size">${esc(r.ingredients)}</textarea>
    <label for="st">Steps <span class="en">one per line</span></label>
    <textarea id="st" style="min-height:220px">${esc(r.steps)}</textarea>
    <div class="row"><button type="button" class="ghost small-btn" id="fill">Copy what the phone heard into Steps</button></div>

    <label>Photo of the dish <span class="en">optional</span></label>
    ${photo ? `<img class="photo" src="${esc(photo)}" alt="">` : ""}
    <input type="file" id="ph" accept="image/*">

    <label class="check"><input type="checkbox" id="rd" ${r.ready ? "checked" : ""}> Checked and ready for the book</label>
    <div class="row"><button type="button" id="save">Save</button><span id="saved" class="muted" role="status"></span></div>
    <div class="row" style="margin-top:40px"><button type="button" class="danger small-btn" id="del">Delete this recipe</button></div>
    <div id="confirm"></div>`;

  const $ = s => document.getElementById(s);
  const gather = () => Object.assign(r, { transcript: $("tr").value, title: $("ti").value.trim(), cook: $("ck").value,
    ingredients: $("ing").value, steps: $("st").value, ready: $("rd").checked });
  $("fill").onclick = () => {
    const parts = $("tr").value.split(/(?<=[.?!।])\s+|\n+/).map(s => s.trim()).filter(Boolean);
    $("st").value = ($("st").value.trim() ? $("st").value.trim() + "\n" : "") + parts.join("\n");
  };
  $("save").onclick = async () => {
    $("save").disabled = true; $("saved").textContent = "Saving…";
    try { await Store.update(gather()); $("saved").textContent = "Saved."; }
    catch (e) { $("saved").textContent = "Not saved: " + e.message; }
    $("save").disabled = false;
  };
  $("ph").onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $("saved").textContent = "Adding photo…";
    try { gather(); await Store.setPhoto(r, await shrink(f)); viewEdit(r.id); }
    catch (err) { $("saved").textContent = "Photo not saved: " + err.message; }
  };
  $("del").onclick = () => {
    $("confirm").innerHTML = `<div class="confirm"><p>Delete "${esc(r.title || "this recipe")}" and its recording? This cannot be undone.</p>
      <div class="row"><button type="button" class="danger" id="yes">Yes, delete</button><button type="button" class="ghost" id="no">Keep it</button></div></div>`;
    $("no").onclick = () => $("confirm").innerHTML = "";
    $("yes").onclick = async () => { await Store.remove(r); location.hash = "#recipes"; };
  };
}

// Phone photos are huge; shrink to 1600px JPEG before saving.
function shrink(file) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height));
      const cv = document.createElement("canvas");
      cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
      cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob(b => b ? res(b) : rej(new Error("could not read photo")), "image/jpeg", 0.85);
      URL.revokeObjectURL(img.src);
    };
    img.onerror = () => rej(new Error("could not read photo"));
    img.src = URL.createObjectURL(file);
  });
}

function qrSvg(text) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

async function viewBook() {
  app.innerHTML = `<p class="loading">Making the book…</p>`;
  const all = (await Store.list()).filter(r => r.ready);
  all.sort((a, b) => (a.cook === b.cook ? (a.createdAt < b.createdAt ? -1 : 1) : C.cooks.findIndex(c => c.id === a.cook) - C.cooks.findIndex(c => c.id === b.cook)));
  const photos = await Promise.all(all.map(r => Store.mediaUrl(r.photo).catch(() => null)));
  const localOnly = !C.publicUrl || !Store.online;
  app.innerHTML = `
    <div class="book-tools no-print">
      <div class="bar"><a class="btn ghost small-btn" href="#recipes">All recipes</a><span class="grow"></span>
        <button type="button" id="print">Print or save as PDF</button></div>
      ${localOnly ? `<p class="msg">The QR codes below are placeholders until the cookbook is online with its own web address. Don't send this version to the printer yet.</p>` : ""}
      <p class="muted" style="font-size:16px">${all.length} recipes, A5 pages. In the print window choose "Save as PDF", paper size A5, margins "Default", and turn on "Background graphics".</p>
    </div>
    <section class="sheet cover">
      <div class="rule"></div><h1>${esc(C.bookTitle)}</h1><p>${esc(C.bookSubtitle)}</p><div class="rule"></div>
      <p>${C.cooks.map(c => esc(c.ta)).join(" · ")}</p>
    </section>
    ${all.length ? all.map((r, i) => {
      const c = cookOf(r.cook);
      return `<section class="sheet">
        <h2>${esc(r.title || "Untitled")}</h2>
        <p class="by">${esc(c.ta)}</p>
        ${photos[i] ? `<img src="${esc(photos[i])}" alt="">` : ""}
        ${lines(r.ingredients).length ? `<h3>தேவையான பொருட்கள் · Ingredients</h3><ul>${lines(r.ingredients).map(l => `<li>${esc(l)}</li>`).join("")}</ul>` : ""}
        ${lines(r.steps).length ? `<h3>செய்முறை · Method</h3><ol>${lines(r.steps).map(l => `<li>${esc(l)}</li>`).join("")}</ol>` : ""}
        <div class="qr">${qrSvg(playUrl(r.id))}<p>அம்மாவின் குரலில் கேட்க ஸ்கேன் செய்யுங்கள்.<br>Scan to hear her tell it.</p></div>
      </section>`;
    }).join("") : `<p class="msg no-print">No recipes are marked "ready for the book" yet. Open a recipe, check it, and tick the box.</p>`}`;
  document.getElementById("print").onclick = () => window.print();
}

async function viewPlay(id) {
  app.innerHTML = `<p class="loading">ஏற்றுகிறது… Loading…</p>`;
  let r = null;
  try { r = await Store.get(id); } catch (e) {}
  if (!r) {
    app.innerHTML = `<div class="play"><h1>${esc(C.bookTitle)}</h1><p class="msg">This recording isn't available here yet. It will play once the cookbook is online.</p></div>`;
    return;
  }
  const c = cookOf(r.cook);
  app.innerHTML = `
    <div class="play">
      <p class="brand">${esc(C.bookTitle)}</p>
      <h1>${esc(r.title || "அம்மாவின் சமையல்")}<span class="en">${esc(c.ta)} · ${esc(c.en)}</span></h1>
      <button type="button" class="big" id="pp" aria-label="Play">${ICON.play}</button>
      <audio id="au" controls preload="metadata" src="${esc(await Store.mediaUrl(r.audio))}"></audio>
    </div>`;
  const a = document.getElementById("au"), b = document.getElementById("pp");
  b.onclick = () => { a.paused ? a.play().catch(() => {}) : a.pause(); };
  a.onplay = () => { b.innerHTML = ICON.pause; b.setAttribute("aria-label", "Pause"); };
  a.onpause = () => { b.innerHTML = ICON.play; b.setAttribute("aria-label", "Play"); };
}

// Chrome's own recordings carry no length, so the seek bar shows nothing. Nudge it to find the end.
document.addEventListener("loadedmetadata", e => {
  const a = e.target;
  if (a.tagName !== "AUDIO" || a.duration !== Infinity || a.dataset.fixed) return;
  a.dataset.fixed = "1";
  a.addEventListener("durationchange", function back() { if (a.duration !== Infinity) { a.currentTime = 0; a.removeEventListener("durationchange", back); } });
  a.currentTime = 1e7;
}, true);

// ================= routing =================
function route() {
  if (rec) return; // never leave a recording half-done
  const h = location.hash.slice(1);
  window.scrollTo(0, 0);
  if (h === "recipes") return viewList();
  if (h === "book") return viewBook();
  if (h.startsWith("edit-")) return viewEdit(h.slice(5));
  if (h.startsWith("play-")) return viewPlay(h.slice(5));
  viewRecord();
}
window.addEventListener("hashchange", route);
route();
}
