{
const C = window.COOKBOOK_CONFIG;
const app = document.getElementById("app");
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const cookOf = id => C.cooks.find(c => c.id === id) || { id, ta: id, en: id, colour: "#888" };
const lines = t => String(t || "").split(/\n+/).map(s => s.trim()).filter(Boolean);
const fmtDate = iso => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const baseUrl = () => C.publicUrl || location.href.split("#")[0];
const playUrl = id => baseUrl() + "#play-" + id;
const store = (k, v) => { try { v === undefined ? (v = localStorage.getItem(k)) : localStorage.setItem(k, v); } catch (e) {} return v; };
const mmss = s => Math.floor(s / 60) + ":" + String(Math.floor(s % 60)).padStart(2, "0");
const theme = night => { document.body.classList.toggle("night", night); document.body.classList.remove("bookview"); };
const $ = id => document.getElementById(id);

// Lucide-style line icons, one stroke weight
const P = {
  mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M19 10v1a7 7 0 0 1-14 0v-1"/><path d="M12 18v4"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1.5"/><rect x="14" y="4" width="4" height="16" rx="1.5"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>',
  chef: '<path d="M6 13.87A4 4 0 0 1 7.41 6a5.11 5.11 0 0 1 1.05-1.54 5 5 0 0 1 7.08 0A5.11 5.11 0 0 1 16.59 6 4 4 0 0 1 18 13.87V21H6Z"/><path d="M6 17h12"/>',
  wave: '<path d="M2 10v3"/><path d="M6 6v11"/><path d="M10 3v18"/><path d="M14 8v7"/><path d="M18 5v13"/><path d="M22 10v3"/>',
  text: '<path d="M17 6.1H3"/><path d="M21 12.1H3"/><path d="M15.1 18H3"/>',
  list: '<path d="M8 6h13"/><path d="M8 12h13"/><path d="M8 18h13"/><path d="M3 6h.01"/><path d="M3 12h.01"/><path d="M3 18h.01"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  qr: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
  printer: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>',
  trash: '<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  spark: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z"/><path d="M19 17v4"/><path d="M17 19h4"/>',
  clip: '<rect x="8" y="2" width="8" height="4" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  redo: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  chev: '<path d="m9 18 6-6-6-6"/>'
};
const I = (n, cls = "i") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const brand = () => `<div class="brand"><span class="dot">${I("chef")}</span>${esc(C.appName || "Our Family Kitchen")}</div>`;
const avatar = c => c.photo ? `<img class="av" src="${esc(c.photo)}" alt="">` : `<span class="av" style="background:${esc(c.colour)}">${c.guest ? I("plus") : esc(c.initial || (c.en.length <= 3 ? c.en : c.en.slice(0, 1)))}</span>`;

// ================= Record ==================
let rec = null; // the recording in progress

function viewRecord(note) {
  theme(true);
  const c = C.cooks.find(x => x.id === store("cook"));
  app.innerHTML = `
    <section class="rec-screen home">
      <div class="topline">${brand()}<a class="btn mini" href="#recipes">${I("list")}Review</a></div>
      ${c ? `<div class="greet">${avatar(c)}<div class="txt"><span>Hello,</span><b>${esc(c.en)}</b></div>
        <button type="button" class="change" id="who" aria-label="Not ${esc(c.en)}? Change who is cooking">Change</button></div>`
          : `<button type="button" class="who-pick" id="who"><span>Who's cooking today?</span>${I("chev")}</button>`}
      ${note ? `<p class="note" style="margin-top:16px">${esc(note)}</p>` : ""}
      <div class="orb-wrap">
        <button type="button" class="orb" id="recBtn" aria-label="Record a recipe">
          ${I("mic")}<span class="lbl">Tap to talk</span>
        </button>
        <p class="hint">Say the <b>dish name</b>, then <b>what you need</b>, then <b>how to cook it</b>.</p>
      </div>
      <a class="book-card" href="#book">
        <span class="mc">${kolam(2)}</span>
        <span class="t"><b>Read our book</b><small id="bookCount">${esc(C.bookTitle || "")}</small></span>
        ${I("chev", "i chev")}
      </a>
    </section>`;
  $("who").onclick = () => pickCook();
  $("recBtn").onclick = () => store("cook") && C.cooks.some(x => x.id === store("cook")) ? startRecording() : pickCook(true);
  Store.syncPending().catch(() => {});
  Store.list().then(all => {
    const n = all.filter(r => r.ready).length, el = $("bookCount");
    if (el) el.textContent = n ? `${n} recipe${n > 1 ? "s" : ""} so far` : "No recipes yet";
  }).catch(() => {});
}

// bottom sheet: pick who is cooking, remembered on this phone
function pickCook(thenRecord) {
  const cur = store("cook");
  const sh = document.createElement("div");
  sh.className = "picker";
  sh.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="Who's cooking?">
    <h2>Who's cooking?</h2>
    ${C.cooks.map(c => `<button type="button" class="row" data-cook="${esc(c.id)}" aria-pressed="${c.id === cur}">${avatar(c)}<span>${esc(c.en)}</span>${c.id === cur ? `<span class="ok">${I("check")}</span>` : ""}</button>`).join("")}
  </div>`;
  const onKey = e => { if (e.key === "Escape") close(); };
  const close = () => { sh.remove(); document.removeEventListener("keydown", onKey); };
  sh.onclick = e => { if (e.target === sh) close(); };
  sh.querySelectorAll(".row").forEach(b => b.onclick = () => {
    store("cook", b.dataset.cook); close(); viewRecord();
    if (thenRecord) startRecording();
  });
  document.addEventListener("keydown", onKey);
  document.body.appendChild(sh);
  sh.querySelector(".row").focus();
}

function pickMime() {
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"])
    if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) return t;
  return "";
}

async function startRecording() {
  if (rec || startRecording.busy) return;
  startRecording.busy = true;
  const b = $("recBtn"); if (b) b.disabled = true;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
  } catch (e) {
    startRecording.busy = false;
    return viewRecord(e && e.name === "NotAllowedError"
      ? "The microphone is blocked. Tap the lock icon next to the web address, allow the microphone, then try again."
      : "Couldn't start the microphone. Please try again.");
  }
  startRecording.busy = false;
  const mime = pickMime();
  const mr = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined);
  rec = { stream, mr, chunks: [], start: Date.now(), done: 0, paused: false, finals: [], partial: "", sr: null, on: true };
  rec.elapsed = () => (rec.done + (rec.paused ? 0 : Date.now() - rec.start)) / 1000;
  mr.ondataavailable = e => e.data.size && rec.chunks.push(e.data);
  mr.start(1000);

  const BARS = 28;
  app.innerHTML = `
    <section class="live-screen">
      <span class="pill" id="pill"><b></b>Recording</span>
      <p class="timer" id="timer" aria-live="off">0:00</p>
      <p class="soft">${esc((C.cooks.find(x => x.id === store("cook")) || {}).en || "")}${store("cook") ? ", take" : "Take"} your time. Speak slowly.</p>
      <div class="wave" id="wave" aria-hidden="true">${"<span></span>".repeat(BARS)}</div>
      <p class="caption" id="live"></p>
      <div class="live-actions">
        <button type="button" class="btn-glass pause" id="pauseBtn">${I("pause")}<span>Pause</span></button>
        <button type="button" class="stop" id="stopBtn"><span class="sq"></span>I'm done</button>
      </div>
    </section>`;
  $("stopBtn").onclick = stopRecording;
  $("pauseBtn").onclick = togglePause;

  try { rec.lock = await navigator.wakeLock.request("screen"); } catch (e) {}

  // live waveform, so the cook can see it is listening
  try {
    const ac = new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === "suspended") ac.resume().catch(() => {});
    const an = ac.createAnalyser(); an.fftSize = 128; an.smoothingTimeConstant = .7;
    ac.createMediaStreamSource(stream).connect(an);
    const buf = new Uint8Array(an.frequencyBinCount), bars = [...$("wave").children];
    rec.ac = ac;
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      if (!rec || !rec.on) return;
      if (rec.paused) { bars.forEach(b => b.style.height = "8%"); requestAnimationFrame(tick); return; }
      an.getByteFrequencyData(buf);
      bars.forEach((b, i) => {
        const mid = Math.abs(i - BARS / 2) / (BARS / 2);
        const v = buf[2 + Math.floor((1 - mid) * 20)] / 255;
        b.style.height = Math.max(8, Math.round(v * (reduce ? 60 : 100))) + "%";
      });
      requestAnimationFrame(tick);
    };
    tick();
  } catch (e) {}

  rec.timer = setInterval(() => { const t = $("timer"); if (t && rec) t.textContent = mmss(rec.elapsed()); }, 500);
  startSpeech();
}

// Best-effort live transcript using the phone's own speech recognition (free; Chrome on Android
// supports Tamil). The audio is what matters; the transcript is only a head start for RJ.
// Give the recogniser the recorder's own microphone track where the browser allows it.
// On Android the recorder and the recogniser can't both open the microphone, so without this no words come through.
function srStart(sr, stream) {
  const t = stream && stream.getAudioTracks()[0];
  if (t && t.readyState === "live") { try { return sr.start(t); } catch (e) { if (e.name !== "InvalidStateError" && e.name !== "TypeError") throw e; } }
  sr.start();
}

// Listen to a saved recording again (silently) and turn it into words. Used when the words were missed while recording.
async function hearRecording(blob, onText, onTime) {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) throw new Error("This browser can't turn speech into words. Please use Chrome.");
  const a = new Audio(); a.muted = true; a.src = URL.createObjectURL(blob);
  await a.play();
  const cap = a.captureStream ? a.captureStream() : a.mozCaptureStream();
  const track = cap.getAudioTracks()[0];
  if (!track) throw new Error("Couldn't read the recording.");
  const finals = []; let partial = "", failed = "";
  const sr = new SR(); sr.lang = C.speechLang; sr.continuous = true; sr.interimResults = true;
  sr.onresult = e => {
    partial = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript.trim();
      if (e.results[i].isFinal) { if (t) finals.push(t); } else partial += " " + t;
    }
    onText((finals.join(" ") + " " + partial).trim());
  };
  return new Promise((done, fail) => {
    sr.onerror = e => { if (["not-allowed", "service-not-allowed", "network", "language-not-supported"].includes(e.error)) failed = e.error; };
    sr.onend = () => {
      if (partial.trim()) { finals.push(partial.trim()); partial = ""; }
      if (!a.ended && !failed) { try { return sr.start(track); } catch (e) {} }
      a.ontimeupdate = null; a.pause(); URL.revokeObjectURL(a.src);
      failed && !finals.length ? fail(new Error(failed === "network" ? "No internet. The words need the internet to come through." : "This phone or browser can't turn Tamil speech into words.")) : done(finals.join(" "));
    };
    a.ontimeupdate = () => onTime && onTime(a.currentTime);
    a.onended = () => { try { sr.stop(); } catch (e) {} };
    try { sr.start(track); } catch (e) { a.ontimeupdate = null; a.pause(); fail(new Error("This browser can't listen to a saved recording. Please use Chrome on a laptop.")); }
  });
}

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
    const live = $("live");
    if (live) live.textContent = (rec.finals.slice(-2).join(" ") + " " + rec.partial).trim();
  };
  sr.onerror = e => { if (rec) rec.srErr = e.error; if (["not-allowed", "service-not-allowed"].includes(e.error)) rec && (rec.noSpeech = true); };
  sr.onend = () => {
    // a partial guess left hanging when recognition ends is kept once, not lost
    if (rec && rec.partial) { rec.finals.push(rec.partial); rec.partial = ""; }
    if (rec && rec.on && !rec.paused && !rec.noSpeech) setTimeout(() => { try { rec && rec.on && !rec.paused && srStart(sr, rec.stream); } catch (e) {} }, 250);
  };
  try { srStart(sr, rec.stream); rec.sr = sr; } catch (e) {}
}

// Pause keeps the same take: audio, timer and words carry on after Resume.
function togglePause() {
  if (!rec) return;
  const btn = $("pauseBtn"), pill = $("pill");
  if (!rec.paused) {
    rec.done += Date.now() - rec.start; rec.paused = true;
    try { rec.mr.pause(); } catch (e) {}
    try { rec.sr && rec.sr.stop(); } catch (e) {}
    btn.className = "btn-grad pause"; btn.innerHTML = I("mic") + "<span>Resume</span>";
    pill.innerHTML = "Paused"; pill.classList.add("paused");
  } else {
    rec.start = Date.now(); rec.paused = false;
    try { rec.mr.resume(); } catch (e) {}
    try { rec.sr && srStart(rec.sr, rec.stream); } catch (e) {}
    btn.className = "btn-glass pause"; btn.innerHTML = I("pause") + "<span>Pause</span>";
    pill.innerHTML = "<b></b>Recording"; pill.classList.remove("paused");
  }
}

async function stopRecording() {
  if (!rec) return;
  const r = rec; const secs = r.elapsed(); r.on = false;
  clearInterval(r.timer);
  try { r.sr && r.sr.stop(); } catch (e) {}
  try { r.lock && r.lock.release(); } catch (e) {}
  try { r.ac && r.ac.close(); } catch (e) {}
  await new Promise(res => { r.mr.onstop = res; r.mr.stop(); });
  r.stream.getTracks().forEach(t => t.stop());
  rec = null;
  if (secs < 2) return viewRecord("That was very short. Please try again.");

  const blob = new Blob(r.chunks, { type: r.mr.mimeType || "audio/webm" });
  const transcript = (r.finals.join("\n") + (r.partial ? "\n" + r.partial : "")).trim();
  viewTake({ blob, transcript, secs });
}

// Listen back before anything is stored. Nothing is saved or uploaded until "Save it".
let take = null, editDirty = false, lastHash = location.hash;
function viewTake(t) {
  theme(true);
  take = t;
  const url = URL.createObjectURL(t.blob);
  app.innerHTML = `
    <section class="done">
      <p class="pill" style="background:rgba(255,181,71,.16);color:#ffd9a0">Not saved yet</p>
      <h1>How was that?</h1>
      <p class="soft">Listen if you like, then save it or record it again.</p>
      <p class="timer" style="font-size:44px;margin:6px 0 0">${mmss(t.secs)}</p>
      <audio id="back" src="${url}" preload="metadata"></audio>
      <div class="actions">
        <button type="button" class="btn-glass" id="listen">${I("play")}<span>Listen</span></button>
        <button type="button" class="btn-grad" id="keep">${I("check")}Save it</button>
        <button type="button" class="btn-glass" id="redo">${I("redo")}Record again</button>
      </div>
      <button type="button" class="admin-link" id="toss" style="background:none;min-height:44px">Throw this one away</button>
      <p id="takeMsg" class="note" hidden></p>
    </section>`;
  const a = $("back"), l = $("listen");
  l.onclick = () => { a.paused ? a.play().catch(() => {}) : a.pause(); };
  a.onplay = () => l.innerHTML = I("pause") + "<span>Pause</span>";
  a.onpause = a.onended = () => l.innerHTML = I("play") + "<span>Listen</span>";
  $("redo").onclick = () => { a.pause(); take = null; URL.revokeObjectURL(url); startRecording(); };
  $("toss").onclick = () => { a.pause(); take = null; URL.revokeObjectURL(url); viewRecord(); };
  $("keep").onclick = async () => {
    a.pause();
    $("keep").disabled = $("redo").disabled = true;
    $("keep").innerHTML = "Saving…";
    try {
      const saved = await Store.saveRecording({ cook: store("cook"), blob: t.blob, transcript: t.transcript });
      take = null; URL.revokeObjectURL(url); viewDone(saved);
    } catch (e) {
      $("takeMsg").hidden = false; $("takeMsg").textContent = "Could not save: " + e.message + ". Please try Save again.";
      $("keep").disabled = $("redo").disabled = false; $("keep").innerHTML = I("check") + "Save it";
    }
  };
}
// Leaving mid-recording or with an unsaved take asks first.
window.addEventListener("beforeunload", e => { if (rec || take || editDirty) { e.preventDefault(); e.returnValue = ""; } });

async function viewDone(saved) {
  theme(true);
  const waiting = await Store.pendingCount();
  app.innerHTML = `
    <section class="done">
      <div class="badge-ok"><svg viewBox="0 0 24 24" aria-hidden="true">${P.check}</svg></div>
      <h1>Saved. Thank you!</h1>
      <p class="soft">Your recipe is saved.</p>
      ${waiting ? `<p class="note">It will send itself when the internet is back.</p>` : ""}
      <audio id="back" src="${esc(await Store.mediaUrl(saved.audio))}" preload="metadata"></audio>
      <div class="actions">
        <button type="button" class="btn-glass" id="listen">${I("play")}<span>Listen back</span></button>
        <button type="button" class="btn-grad" id="again">${I("mic")}Record another</button>
      </div>
      <a class="admin-link" href="#record">Back to home</a>
    </section>`;
  const a = $("back"), l = $("listen");
  l.onclick = () => { a.paused ? a.play().catch(() => {}) : a.pause(); };
  a.onplay = () => l.innerHTML = I("pause") + "<span>Pause</span>";
  a.onpause = a.onended = () => l.innerHTML = I("play") + "<span>Listen back</span>";
  $("again").onclick = () => viewRecord();
}

// ================= RJ: review =================
async function viewList() {
  theme(false);
  app.innerHTML = `<p class="loading">Loading recipes…</p>`;
  let all, err = "";
  try { all = await Store.list(); err = all.error; } catch (e) { all = []; err = e.message; }
  const thumbs = await Promise.all(all.map(r => Store.mediaUrl(r.photo).catch(() => null)));
  const ready = all.filter(r => r.ready).length;
  app.innerHTML = `
    <div class="topbar">
      <a class="btn btn-line btn-sm" href="#record">${I("back")}Home</a><span class="grow"></span>
      <a class="btn btn-grad btn-sm" href="#book">${I("book")}Open book</a>
    </div>
    <h1>Recipes</h1>
    <div class="stats">
      <div class="stat"><b>${all.length}</b><span>Recorded</span></div>
      <div class="stat ${all.length - ready ? "hot" : ""}"><b>${all.length - ready}</b><span>To review</span></div>
      <div class="stat"><b>${ready}</b><span>In the book</span></div>
    </div>
    ${Store.online ? "" : `<p class="note" style="margin-bottom:14px">Recordings are kept on this device only until online storage is set up.</p>`}
    ${err ? `<p class="note" style="margin-bottom:14px">Can't reach online storage right now, so only recordings on this phone are shown. Check the internet and reload.</p>` : ""}
    <div class="list">${all.length ? [...all].reverse().map(r => {
      const c = cookOf(r.cook), th = thumbs[all.indexOf(r)];
      return `<a class="row-card" href="#edit-${esc(r.id)}">
        ${th ? `<img class="thumb" src="${esc(th)}" alt="">` : `<span class="thumb" style="background:${esc(c.colour)}">${I("wave")}</span>`}
        <span class="t"><b>${esc(r.title || "Untitled recording")}</b><small>${esc(c.en)} · ${fmtDate(r.createdAt)}${r.synced === false && Store.online ? " · uploading" : ""}</small></span>
        <span class="tag ${r.ready ? "ok" : ""}">${r.ready ? "In book" : "Review"}</span></a>`;
    }).join("") : `<div class="empty">${I("mic")}<p><b>No recordings yet</b></p><p>Go back and tap the orange button to record the first recipe.</p></div>`}</div>`;
}

async function viewEdit(id) {
  theme(false);
  app.innerHTML = `<p class="loading">Loading…</p>`;
  let r = null, getErr = false;
  try { r = await Store.get(id); } catch (e) { getErr = true; }
  if (getErr) { app.innerHTML = `<div class="empty"><p><b>Can't reach online storage</b></p><p>Check the internet, then reload this page.</p><p style="margin-top:12px"><a href="#recipes">Back to all recipes</a></p></div>`; return; }
  if (!r) { app.innerHTML = `<div class="empty"><p><b>Recipe not found</b></p><p><a href="#recipes">Back to all recipes</a></p></div>`; return; }
  const audio = await Store.mediaUrl(r.audio), photo = await Store.mediaUrl(r.photo);
  const c = cookOf(r.cook);
  app.innerHTML = `
    <div class="topbar">
      <a class="btn btn-line btn-sm" href="#recipes">${I("back")}Recipes</a><span class="grow"></span>
      <a class="btn btn-line btn-sm" href="#page-${esc(r.id)}">${I("printer")}Page</a>
      <a class="btn btn-line btn-sm" href="#play-${esc(r.id)}">${I("qr")}QR</a>
    </div>
    <h1>${esc(r.title || "Untitled recording")}</h1>
    <p class="soft" style="margin:6px 0 20px">${esc(c.en)} · recorded ${fmtDate(r.createdAt)}</p>

    <div class="card">
      <h2>${I("wave")}The recording</h2>
      <audio controls preload="metadata" src="${esc(audio || "")}"></audio>
      <div class="btnrow"><a class="btn btn-line btn-sm" href="${esc(audio || "")}" download="recipe-${esc(r.id)}">${I("download")}Download audio</a></div>
    </div>

    <div class="card">
      <h2>${I("text")}What the phone heard</h2>
      <textarea id="tr" aria-label="Transcript">${esc(r.transcript)}</textarea>
      <p class="help" id="trHelp">${r.transcript ? "A rough draft from the phone. Fix any words you like, then let Claude tidy it into a recipe." : "The words weren't picked up while recording, but the voice is saved. Tap the button below and the app will listen to the recording again and write the words."}</p>
      <div class="btnrow"><button type="button" class="${r.transcript ? "btn-line" : "btn-grad"} btn-sm" id="hear">${I("wave")}${r.transcript ? "Listen again for the words" : "Get the words from the recording"}</button></div>
    </div>

    <div class="card ai">
      <h2>${I("spark")}Clean up with Claude</h2>
      <ol class="steps3">
        <li><b>Open Claude.</b> It opens in a new tab with the words and the instructions already filled in. Press send.</li>
        <li><b>Copy Claude's whole answer.</b></li>
        <li><b>Fill the recipe.</b> Tap the button below. Check it, then Save.</li>
      </ol>
      <div class="btnrow">
        <button type="button" class="btn-grad btn-sm" id="ask">${I("spark")}Open Claude</button>
        <button type="button" class="btn-line btn-sm" id="pasteBtn">${I("clip")}Fill from Claude's answer</button>
      </div>
      <p class="help" id="aiMsg" role="status"></p>
      <details id="manual"><summary>Paste the answer by hand instead</summary>
        <textarea id="aiOut" aria-label="Claude's answer" placeholder="TITLE: ...&#10;INGREDIENTS:&#10;- ...&#10;STEPS:&#10;1. ..."></textarea>
        <div class="btnrow"><button type="button" class="btn-line btn-sm" id="applyBtn">Fill the recipe</button></div>
      </details>
    </div>

    <div class="card">
      <h2>${I("list")}Recipe</h2>
      <label for="ti">Dish name</label>
      <input type="text" id="ti" value="${esc(r.title)}" placeholder="e.g. வத்தக் குழம்பு">
      <label for="ck">Whose recipe</label>
      <select id="ck">${C.cooks.some(o => o.id === r.cook) ? "" : `<option value="${esc(r.cook)}" selected>Not set (${esc(r.cook || "unknown")})</option>`}${C.cooks.map(o => `<option value="${esc(o.id)}" ${o.id === r.cook ? "selected" : ""}>${esc(o.en)}</option>`).join("")}</select>
      <label for="ing">Ingredients, one per line</label>
      <textarea id="ing" placeholder="துவரம் பருப்பு - 1 cup&#10;Tamarind - lemon size">${esc(r.ingredients)}</textarea>
      <label for="st">Steps, one per line</label>
      <textarea id="st" style="min-height:200px">${esc(r.steps)}</textarea>
    </div>

    <div class="card">
      <h2>${I("image")}Photo of the dish</h2>
      <label class="photo-drop ${photo ? "has" : ""}">
        ${photo ? `<img src="${esc(photo)}" alt=""><span>Change photo</span>` : `${I("image")}<span>Add a photo (optional)</span>`}
        <input type="file" id="ph" accept="image/*" aria-label="Photo of the dish">
      </label>
    </div>

    <div class="card">
      <label class="switch"><input type="checkbox" id="rd" ${r.ready ? "checked" : ""}>Checked and ready for the book</label>
    </div>

    <div class="btnrow" style="margin:24px 0 8px"><button type="button" class="btn-danger btn-sm" id="del">${I("trash")}Delete recipe</button></div>
    <div id="confirm"></div>

    <div class="savebar"><button type="button" class="btn-grad" id="save">Save changes</button><span id="saved" class="status" role="status"></span></div>`;

  editDirty = false;
  $("hear").onclick = async () => {
    const btn = $("hear"), tr = $("tr"), help = $("trHelp"), before = tr.value;
    if (before.trim() && !confirm("Replace the words in the box with what the app hears now?")) return;
    btn.disabled = true; btn.innerHTML = I("wave") + "Listening…";
    help.textContent = "Listening to the recording. This takes as long as the recording itself. Keep this page open.";
    try {
      const blob = await Store.mediaBlob(r.audio);
      const text = await hearRecording(blob, t => { tr.value = t; }, t => { btn.innerHTML = I("wave") + "Listening… " + mmss(t); });
      tr.value = text || before;
      help.textContent = text ? "Done. Fix any words you like, then let Claude tidy it into a recipe." : "No words came through. The recording may be quiet or noisy. You can type the words roughly instead.";
      if (text) { editDirty = true; $("saved").textContent = "Not saved"; }
    } catch (e) { tr.value = before; help.textContent = e.message; }
    btn.disabled = false; btn.innerHTML = I("wave") + "Listen again for the words";
  };
  app.querySelectorAll("#tr, #ti, #ck, #ing, #st, #rd").forEach(el => el.addEventListener("input", () => { editDirty = true; $("saved").textContent = "Not saved"; }));
  const gather = () => Object.assign(r, { transcript: $("tr").value, title: $("ti").value.trim(), cook: $("ck").value,
    ingredients: $("ing").value, steps: $("st").value, ready: $("rd").checked });
  const fillFrom = text => {
    const got = parseRecipe(text);
    if (!got) { $("aiMsg").textContent = "That doesn't look like Claude's recipe answer. Copy the whole reply, starting from TITLE."; return false; }
    if (got.title) $("ti").value = got.title;
    if (got.ingredients.length) $("ing").value = got.ingredients.join("\n");
    if (got.steps.length) $("st").value = got.steps.join("\n");
    editDirty = true; $("saved").textContent = "Not saved";
    $("aiMsg").textContent = `Filled: ${got.ingredients.length} ingredients, ${got.steps.length} steps. Check them, then Save.`;
    $("ti").scrollIntoView({ behavior: "smooth", block: "center" });
    return true;
  };
  $("ask").onclick = () => {
    const prompt = claudePrompt(cookOf($("ck").value), $("tr").value);
    if (!$("tr").value.trim()) { $("aiMsg").textContent = "There are no words to clean up yet. Type roughly what was said first."; return; }
    try { navigator.clipboard.writeText(prompt).catch(() => {}); } catch (e) {}
    window.open("https://claude.ai/new?q=" + encodeURIComponent(prompt), "_blank", "noopener");
    $("aiMsg").textContent = "Claude opened in a new tab (the prompt is also copied, in case the box is empty). Come back here when it has answered.";
  };
  $("pasteBtn").onclick = async () => {
    try { const t = await navigator.clipboard.readText(); if (fillFrom(t)) return; }
    catch (e) { $("aiMsg").textContent = "Your browser didn't let me read the clipboard. Paste the answer in the box below instead."; }
    $("manual").open = true;
  };
  $("applyBtn").onclick = () => fillFrom($("aiOut").value);
  $("save").onclick = async () => {
    $("save").disabled = true; $("saved").textContent = "Saving…";
    try { await Store.update(gather()); editDirty = false; $("saved").textContent = "Saved"; }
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
    $("confirm").innerHTML = `<div class="confirm"><p><b>Delete "${esc(r.title || "this recipe")}"?</b> Its recording goes too. This can't be undone.</p>
      <div class="btnrow"><button type="button" class="btn-danger btn-sm" id="yes">Yes, delete</button><button type="button" class="btn-line btn-sm" id="no">Keep it</button></div></div>`;
    $("no").onclick = () => $("confirm").innerHTML = "";
    $("yes").onclick = async () => { await Store.remove(r); editDirty = false; location.hash = "#recipes"; };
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

// The instructions Claude gets. Asks for a fixed plain-text shape that parseRecipe() can read.
function claudePrompt(cook, transcript) {
  return `Please turn this voice recording into a recipe for our family cookbook.

The cook is ${cook.guest ? "a family guest" : cook.en}. They spoke in Tamil mixed with English, and the text below came from a phone's speech recognition, so it has mistakes and missing punctuation.

How to write it:
- Fix words the phone obviously misheard, using cooking sense.
- Keep Tamil words in Tamil script and English words in English, the way they were said. Don't translate.
- Keep their quantities, timings and tips. Don't invent ingredients or steps that weren't mentioned.
- Each ingredient on its own line with its quantity, if one was given.
- Short, clear steps in the order they were said.

Reply with ONLY this, nothing before or after:
TITLE: <dish name>
INGREDIENTS:
- <ingredient - quantity>
STEPS:
1. <step>

Transcript:
"""
${transcript.trim()}
"""`;
}

// Reads Claude's answer (tolerates markdown bold, headings and bullets).
function parseRecipe(text) {
  const t = String(text || "").replace(/\r/g, "").replace(/\*\*/g, "").replace(/^#+\s*/gm, "");
  const m = t.match(/TITLE\s*:\s*(.+)/i);
  const sec = name => {
    const re = new RegExp("^\\s*" + name + "\\s*:?\\s*$([\\s\\S]*?)(?=^\\s*(?:TITLE|INGREDIENTS|STEPS|METHOD)\\s*:|$(?![\\s\\S]))", "im");
    const x = t.match(re);
    return x ? x[1].split("\n").map(l => l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, "").trim()).filter(Boolean) : [];
  };
  const ingredients = sec("INGREDIENTS"), steps = sec("STEPS").length ? sec("STEPS") : sec("METHOD");
  if (!m && !ingredients.length && !steps.length) return null;
  return { title: m ? m[1].trim() : "", ingredients, steps };
}

function qrSvg(text) {
  const q = qrcode(0, "M"); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 0, scalable: true });
}

// Kolam: dots on a diamond grid, each wrapped in a turned rounded square, as drawn on thresholds at home.
function kolam(n = 4) {
  const pts = [];
  for (let r = -n; r <= n; r++) for (let c = -n; c <= n; c++) if (Math.abs(r) + Math.abs(c) <= n && (r + c + n) % 2 === 0) pts.push([c, r]);
  const g = 10, S = (n + 1.6) * g;
  const loops = pts.map(([x, y]) => `<rect x="${x * g - 6.2}" y="${y * g - 6.2}" width="12.4" height="12.4" rx="4.2" transform="rotate(45 ${x * g} ${y * g})"/>`).join("");
  const dots = pts.map(([x, y]) => `<circle cx="${x * g}" cy="${y * g}" r="1.1" fill="currentColor" stroke="none"/>`).join("");
  return `<svg class="kolam" viewBox="${-S} ${-S} ${2 * S} ${2 * S}" fill="none" stroke="currentColor" stroke-width="1.1" aria-hidden="true">
    <circle r="${S - 2}" stroke-width=".8"/><circle r="${S - 5}" stroke-width=".5" stroke-dasharray="1 3"/>${loops}${dots}</svg>`;
}
const ORN = `<svg class="orn" viewBox="0 0 90 30" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true"><path d="M2 15h24M64 15h24"/><rect x="38" y="8" width="14" height="14" rx="4" transform="rotate(45 45 15)"/><rect x="27" y="11" width="8" height="8" rx="2.5" transform="rotate(45 31 15)"/><rect x="55" y="11" width="8" height="8" rx="2.5" transform="rotate(45 59 15)"/><circle cx="45" cy="15" r="1.4" fill="currentColor"/></svg>`;
const RULE = `<svg viewBox="0 0 30 10" fill="none" stroke="currentColor" stroke-width="1" aria-hidden="true"><rect x="10.5" y="0.5" width="9" height="9" rx="2.8" transform="rotate(45 15 5)"/><circle cx="15" cy="5" r="1.1" fill="currentColor"/><circle cx="4" cy="5" r=".9" fill="currentColor"/><circle cx="26" cy="5" r=".9" fill="currentColor"/></svg>`;

function recipePage(r, c, tpl, folio, ph, single) {
  const ing = lines(r.ingredients), st = lines(r.steps);
  return `<section class="sheet recipe ${tpl}" id="pg-${esc(r.id)}">
        <div class="run"><span>${esc(c.ta)}</span><span>${esc(C.bookTitleEn || C.appName || "")}</span></div>
        <div class="head">
          <div><h2>${esc(r.title || "Untitled")}</h2><div class="rule">${RULE}</div></div>
          <figure class="voice"><div class="qrbox">${qrSvg(playUrl(r.id))}</div><figcaption>Scan to hear <br>the recording</figcaption></figure>
        </div>
        ${ph ? `<img class="photo" src="${esc(ph)}" alt="">` : ""}
        <div class="cols ${ing.length && st.length ? "" : "solo"}">
          ${ing.length ? `<div class="ing"><h3>You will need</h3><ul>${ing.map(l => `<li>${esc(l)}</li>`).join("")}</ul></div>` : ""}
          ${st.length ? `<div><h3>Method</h3><ol>${st.map(l => `<li>${esc(l)}</li>`).join("")}</ol></div>` : ""}
        </div>
        <span class="folio">${folio}</span>
        ${single ? "" : `<a class="pg-btn no-print" href="#page-${esc(r.id)}">${I("printer")}Save this page</a>`}
      </section>`;
}

// The whole book, or one recipe page on its own (#page-<id>) for printing or saving just that page.
async function viewBook(only) {
  theme(false);
  app.innerHTML = `<p class="loading">Making the book…</p>`;
  const all = (await Store.list()).filter(r => only ? r.id === only : r.ready);
  const photos = new Map(await Promise.all(all.map(async r => [r.id, await Store.mediaUrl(r.photo).catch(() => null)])));
  const placeholder = !C.publicUrl || !Store.online;
  const year = new Date().getFullYear();
  const family = C.cooks.filter(c => !c.guest);
  const names = family.map(c => esc(c.ta)).join("<i></i>");
  let folio = 3, chapterNo = 0;
  const pages = [];
  for (const c of C.cooks) {
    const mine = all.filter(r => r.cook === c.id || (c.guest && !C.cooks.some(k => k.id === r.cook))).sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    if (!mine.length) continue;
    chapterNo++;
    const tpl = "t-" + (c.template || "silk");
    if (only) { mine.forEach(r => pages.push(recipePage(r, c, tpl, "", photos.get(r.id), true))); continue; }
    pages.push(`<section class="sheet plain chapter ${tpl}">
      <div class="mid"><p class="num">Chapter ${chapterNo}</p>${ORN}
      <h2>${esc(c.guest ? "விருந்தினர் சமையல்" : c.ta)}</h2><p class="en">${c.guest ? "From the friends at our table" : "From " + esc(c.en) + "'s kitchen"}</p>
      ${c.motto ? `<p class="motto">${esc(c.motto)}</p>` : ""}
      <p class="count">${mine.length} recipe${mine.length === 1 ? "" : "s"}</p></div></section>`);
    folio++;
    for (const r of mine) { folio++; pages.push(recipePage(r, c, tpl, folio, photos.get(r.id))); }
  }
  app.innerHTML = `
    <div class="book-tools no-print">
      <div class="topbar"><a class="btn btn-line btn-sm" href="${only ? "#edit-" + esc(only) : "#record"}">${I("back")}${only ? "Back to recipe" : "Home"}</a>${only ? "" : `<a class="btn btn-line btn-sm" href="#recipes">Review</a>`}<span class="grow"></span>
        <button type="button" class="btn-grad btn-sm" id="print">${I("printer")}Print / PDF</button></div>
      <h1>${only ? "Just this page" : "The book"}</h1>
      ${placeholder ? `<p class="note" style="margin-top:12px">QR codes are placeholders until the cookbook is online. Don't print this version yet.</p>` : ""}
      <p class="help">${only ? "One A5 page, in its cook's style." : `${all.length} recipe${all.length === 1 ? "" : "s"} · A5 pages.`} In the print window pick "Save as PDF", paper A5, margins "Default", and turn on "Background graphics".</p>
    </div>
    <div class="book">
      ${only ? "" : `<section class="sheet cover">
        <div class="frame"></div>
        <p class="top">A family cookbook</p>
        <div class="medal" style="color:var(--gold-lt)">${kolam(4)}</div>
        <div><h1>${esc(C.bookTitle)}</h1><p class="en-title">${esc(C.bookTitleEn || C.appName || "")}</p><p class="sub">${esc(C.bookSubtitle)}</p></div>
        <p class="names">${names}</p>
      </section>
      <section class="sheet plain titlepage">
        ${ORN}<h1>${esc(C.bookTitle)}</h1><p class="en-title">${esc(C.bookTitleEn || C.appName || "")}</p>
        <p class="from">Recipes from the kitchens of</p><p class="names">${family.map(c => esc(c.ta)).join(", ").replace(/, ([^,]*)$/, " &amp; $1")}</p>
        <p class="yr">${year}</p>
      </section>
      <section class="sheet plain dedication">
        ${ORN}<p>${esc(C.bookDedication || "")}</p>${ORN}
      </section>`}
      ${pages.join("") || `<div class="empty no-print">${I("book")}<p><b>No recipes in the book yet</b></p><p>Open a recipe, check it, and switch on "ready for the book".</p></div>`}
    </div>`;
  $("print").onclick = () => window.print();
  if (!only && pages.length && C.flipBook) bookReader(app.querySelector(".book"));
}

// On screen the book reads like a real one: two-page spreads on wide screens, one page on phones,
// with a small page-turn. Print ignores all of this and prints every page in order.
function bookReader(book) {
  const sheets = [...book.querySelectorAll(".sheet")];
  const nav = document.createElement("div");
  nav.className = "reader-nav no-print";
  nav.innerHTML = `<button type="button" class="btn-line icon-btn" id="pgPrev" aria-label="Previous page">${I("back")}</button>
    <span id="pgNo" aria-live="polite"></span>
    <button type="button" class="btn-line icon-btn" id="pgNext" aria-label="Next page">${I("chev")}</button>`;
  book.after(nav);
  document.body.classList.add("bookview");
  book.classList.add("reading");
  const wideQ = matchMedia("(min-width: 1000px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
  let spreads = [], at = 0, busy = false;
  const build = () => {
    spreads = wideQ.matches ? [[0], ...Array.from({ length: Math.ceil((sheets.length - 1) / 2) }, (_, i) => sheets.slice(1 + 2 * i, 3 + 2 * i).map((_, k) => 1 + 2 * i + k))] : sheets.map((_, i) => [i]);
  };
  const fit = () => {
    if (!wideQ.matches) return book.style.removeProperty("zoom");
    const pw = sheets[0].offsetWidth || 560, ph = 210 / 148 * pw;
    const top = book.getBoundingClientRect().top + scrollY;
    book.style.zoom = Math.min(1, (innerWidth - 64) / (2 * pw), Math.max(innerHeight - top - 110, 420) / ph).toFixed(3);
  };
  const paint = () => {
    const sp = spreads[at];
    sheets.forEach((s, i) => { s.classList.toggle("on", sp.includes(i)); s.classList.remove("left", "right", "alone"); });
    if (sp.length === 2) { sheets[sp[0]].classList.add("left"); sheets[sp[1]].classList.add("right"); } else sheets[sp[0]].classList.add("alone");
    const n = sp.map(i => i + 1);
    $("pgNo").textContent = (n.length > 1 ? `Pages ${n[0]}–${n[1]}` : `Page ${n[0]}`) + ` of ${sheets.length}`;
    $("pgPrev").disabled = at === 0; $("pgNext").disabled = at === spreads.length - 1;
  };
  const go = dir => {
    const to = at + dir;
    if (busy || to < 0 || to >= spreads.length) return;
    const out = spreads[at].map(i => sheets[i]);
    const swap = () => { at = to; paint(); if (!wideQ.matches) book.scrollIntoView({ block: "start" }); };
    if (still.matches || !out[0].animate) return swap();
    busy = true;
    // the page lifts away from the spine, then the next one settles in
    const turner = dir > 0 ? out[out.length - 1] : out[0];
    const origin = wideQ.matches ? (dir > 0 ? "left center" : "right center") : (dir > 0 ? "left center" : "right center");
    turner.style.transformOrigin = origin;
    turner.animate([{ transform: "rotateY(0)", filter: "brightness(1)" }, { transform: `rotateY(${dir > 0 ? -88 : 88}deg)`, filter: "brightness(.8)" }],
      { duration: 260, easing: "cubic-bezier(.5,0,.75,0)" }).finished.then(() => {
      turner.style.transformOrigin = "";
      swap();
      const inc = spreads[at].map(i => sheets[i]), lands = dir > 0 ? inc[0] : inc[inc.length - 1];
      lands.style.transformOrigin = dir > 0 ? "right center" : "left center";
      if (!wideQ.matches) lands.style.transformOrigin = dir > 0 ? "left center" : "right center";
      return lands.animate([{ transform: `rotateY(${dir > 0 ? 88 : -88}deg)`, filter: "brightness(.8)" }, { transform: "rotateY(0)", filter: "brightness(1)" }],
        { duration: 300, easing: "cubic-bezier(.2,.8,.2,1)" }).finished.then(() => { lands.style.transformOrigin = ""; });
    }).finally(() => { busy = false; });
  };
  $("pgPrev").onclick = () => go(-1);
  $("pgNext").onclick = () => go(1);
  const key = e => { if (!document.body.contains(book)) return removeEventListener("keydown", key); if (e.key === "ArrowRight") go(1); if (e.key === "ArrowLeft") go(-1); };
  addEventListener("keydown", key);
  let x0 = null;
  book.addEventListener("pointerdown", e => { x0 = e.clientX; });
  book.addEventListener("pointerup", e => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
  const re = () => { if (!document.body.contains(book)) return; const cur = spreads[at][0]; build(); at = Math.max(0, spreads.findIndex(sp => sp.includes(cur))); fit(); paint(); };
  wideQ.addEventListener("change", re); addEventListener("resize", fit);
  build(); fit(); paint();
}

async function viewPlay(id) {
  theme(true);
  app.innerHTML = `<p class="loading">Loading…</p>`;
  // Once the book is made permanent, each voice lives on this same site as a plain file (keep/<id>.json + audio).
  // The QR address never changes; we just prefer the kept copy over online storage.
  let r = null, src = "";
  try {
    const k = await fetch("keep/" + encodeURIComponent(id) + ".json", { cache: "no-cache" });
    if (k.ok) { r = await k.json(); src = "keep/" + r.audioFile; }
  } catch (e) {}
  if (!r) try { r = await Store.get(id); } catch (e) {}
  if (!r) {
    app.innerHTML = `<section class="play">${brand()}<p class="note" style="margin-top:20px">This recording isn't available here yet. It will play once the cookbook is online.</p></section>`;
    return;
  }
  const c = cookOf(r.cook), R = 114, L = 2 * Math.PI * R;
  app.innerHTML = `
    <section class="play">
      ${brand()}
      <h1 style="margin-top:28px">${esc(r.title || "A family recipe")}</h1>
      <p class="who">In ${c.guest ? "our guest" : esc(c.en)}'s own voice</p>
      <button type="button" class="play-orb" id="pp" aria-label="Play">
        <svg class="ring" viewBox="0 0 240 240" aria-hidden="true"><circle cx="120" cy="120" r="${R}" stroke-dasharray="${L}" stroke-dashoffset="${L}" id="ring"/></svg>
        ${I("play")}
      </button>
      <p class="time" id="tm">0:00</p>
      <audio id="au" preload="metadata" src="${esc(src || await Store.mediaUrl(r.audio))}"></audio>
    </section>`;
  const a = $("au"), b = $("pp");
  b.onclick = () => { a.paused ? a.play().catch(() => {}) : a.pause(); };
  a.onplay = () => { b.innerHTML = b.innerHTML.replace(/<svg class="i"[\s\S]*<\/svg>$/, I("pause")); b.setAttribute("aria-label", "Pause"); };
  a.onpause = a.onended = () => { b.innerHTML = b.innerHTML.replace(/<svg class="i"[\s\S]*<\/svg>$/, I("play")); b.setAttribute("aria-label", "Play"); };
  a.ontimeupdate = () => {
    $("tm").textContent = mmss(a.currentTime) + (isFinite(a.duration) ? " / " + mmss(a.duration) : "");
    if (isFinite(a.duration) && a.duration) $("ring").setAttribute("stroke-dashoffset", L * (1 - a.currentTime / a.duration));
  };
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
  if (take && !confirm("You have a recording that isn't saved. Leave without saving it?")) { history.replaceState(null, "", lastHash || "#record"); return; }
  if (editDirty && !confirm("You have changes that aren't saved. Leave without saving them?")) { history.replaceState(null, "", lastHash); return; }
  take = null; editDirty = false; lastHash = location.hash;
  const h = location.hash.slice(1);
  window.scrollTo(0, 0);
  if (h === "recipes") return viewList();
  if (h === "book") return viewBook();
  if (h.startsWith("page-")) return viewBook(h.slice(5));
  if (h.startsWith("edit-")) return viewEdit(h.slice(5));
  if (h.startsWith("play-")) return viewPlay(h.slice(5));
  viewRecord();
}
window.addEventListener("hashchange", route);
window.addEventListener("online", () => Store.syncPending().catch(() => {}));
route();
}
