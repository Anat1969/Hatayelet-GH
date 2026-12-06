/* הפתחים בחומת החולות: ממשק מעקב והצגה. בלי ספריות ובלי בנייה. */
(() => {
const SB_URL = "https://cbhexpybdggwzyakgagd.supabase.co";
const SB_KEY = "sb_publishable_1KSwG6rqTzBSHmI2RxX6Fw_EEcuKzk3";
const LS = "hatayelet-state-v1";

const TABS = [
  ["cover", "כריכה"], ["inspo", "השראה"], ["mission", "הבעיה"], ["process", "תהליך"], ["vision", "הפתרון"], ["map", "מעקב"], ["solutions", "רכיבים"],
  ["budget", "תקציב"], ["timeline", "ציר זמן"], ["materials", "חומרים"], ["contacts", "אנשי קשר"]
];
const K = { fact: "עובדה", interp: "פרשנות", assume: "הנחה לאימות" };
const MTYPES = { canva: "קנבה", drive: "דרייב", mail: "מייל", image: "תמונה", video: "סרטון", doc: "מסמך", link: "קישור" };

let S = clone(window.SEED);
let ui = { tab: "cover", sel: 2, mFilter: "all", view: {} };
let lmap = null;
const $ = (q, el = document) => el.querySelector(q);
const app = $("#app");

function clone(o) { return JSON.parse(JSON.stringify(o)); }
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
function money(n) { return n == null || n === "" || isNaN(n) ? "לא ידוע" : Number(n).toLocaleString("he-IL") + " ₪"; }
function dateHe(d) { if (!d) return ""; const [y, m, dd] = d.split("-"); return `${+dd}.${+m}.${y}`; }
function kTag(k) { return k ? `<span class="k k-${k}">${K[k]}</span>` : ""; }
function uid(p) { return p + Math.random().toString(36).slice(2, 8); }
function getP(path) { return path.split(".").reduce((o, k) => o?.[k], S); }
function setP(path, v) { const ks = path.split("."); const last = ks.pop(); const o = ks.reduce((o, k) => (o[k] ??= {}), S); o[last] = v; }
// כל עריכה נרשמת, כדי שתישמר גם כשמעלים גרסת נתונים
function rec(path, v) { setP(path, v); (S.edits ??= {})[path] = v; }
function ed(path, tag = "span", cls = "") {
  const v = getP(path);
  return `<${tag} class="${cls}" data-path="${path}">${esc(v ?? "")}</${tag}>`;
}
// טקסט קבוע בממשק: ניתן לעריכה ונשמר ב-S.texts
function T(key, def) { return `<span data-t="${key}">${S.texts?.[key] ?? def}</span>`; }
function cleanHtml(h) {
  const d = document.createElement("div"); d.innerHTML = h;
  const walk = n => [...n.childNodes].forEach(c => {
    if (c.nodeType === 3) return;
    if (c.nodeType !== 1) { c.remove(); return; }
    walk(c);
    if (["B", "STRONG", "MARK", "BR"].includes(c.tagName)) { [...c.attributes].forEach(a => c.removeAttribute(a.name)); return; }
    if (c.tagName === "DIV" || c.tagName === "P") c.before(document.createElement("br"));
    c.replaceWith(...c.childNodes);
  });
  walk(d);
  return d.innerHTML.replace(/&nbsp;/g, " ").replace(/^(<br>)+/, "").trim();
}
const isEditing = () => document.body.classList.contains("editing");

/* ---------- שלבים ותמונות לכל פתח ---------- */
const PHASES = [
  { key: "done", label: "נעשה", color: "#4F8A5B" },
  { key: "doing", label: "בעבודה", color: "#C98A2B" },
  { key: "future", label: "בעתיד", color: "#5B7A99" }
];
function phaseOf(o) { return PHASES[o.status === "done" ? 0 : o.status === "design" ? 1 : 2]; }
const IMGS = {};
const IMGLS = k => `hatayelet-img-${k}`;
// מקור תמונה: כתובת רגילה, או "img:מפתח" לתמונה שהועלתה לענן
const imgSrc = v => (v && String(v).startsWith("img:")) ? (IMGS[v.slice(4)] || "") : (v || "");
// חלופות הפתרון לכל פתח: ההשראה מהמצגת ועוד חלופות שמעלים
function altsOf(o) {
  const a = (S.alts ??= {})[o.id] ??= { pick: "base", list: [] };
  return [{ id: "base", title: S.texts?.["alt.base"] ?? "השראה מהמצגת", src: o.after || o.photo, base: true }, ...a.list.map((x, j) => ({ ...x, j, src: imgSrc(x.src) }))];
}
function afterOf(o) { const L = altsOf(o), id = S.alts[o.id].pick; const x = L.find(a => a.id === id) || L[0]; return { ...x, own: !x.base }; }
const SBH = { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` };
async function loadImgs() {
  Object.keys(localStorage).filter(k => k.startsWith("hatayelet-img-")).forEach(k => IMGS[k.slice(14)] = localStorage.getItem(k));
  try {
    const r = await fetch(`${SB_URL}/rest/v1/hatayelet_state?id=like.img:*&select=id,data`, { headers: SBH });
    const rows = await r.json();
    (Array.isArray(rows) ? rows : []).forEach(x => { const k = x.id.slice(4); if (x.data?.src) IMGS[k] = x.data.src; else delete IMGS[k]; });
  } catch (e) {}
}
async function putImg(key, src) {
  if (src) { IMGS[key] = src; try { localStorage.setItem(IMGLS(key), src); } catch (e) {} }
  else { delete IMGS[key]; localStorage.removeItem(IMGLS(key)); }
  status("שומר תמונה...");
  try {
    const r = await fetch(`${SB_URL}/rest/v1/hatayelet_state`, { method: "POST",
      headers: { ...SBH, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ id: `img:${key}`, data: { src: src || null }, updated_at: new Date().toISOString() }) });
    if (!r.ok) throw new Error(r.status);
    status("התמונה נשמרה בענן", "ok"); return true;
  } catch (e) { status("התמונה נשמרה במכשיר בלבד", "err"); return false; }
}
// הקטנת תמונה לפני שמירה: עד 1600 פיקסלים, JPEG
function shrink(file) {
  return new Promise((ok, no) => {
    const im = new Image(); im.onerror = no;
    im.onload = () => { const s = Math.min(1, 1600 / Math.max(im.width, im.height)); const c = document.createElement("canvas");
      c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(im.src); ok(c.toDataURL("image/jpeg", .84)); };
    im.src = URL.createObjectURL(file);
  });
}
async function copyImg(src) {
  try {
    const blob = await new Promise((ok, no) => { const im = new Image(); im.crossOrigin = "anonymous"; im.onerror = no;
      im.onload = () => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext("2d").drawImage(im, 0, 0); c.toBlob(ok, "image/png"); };
      im.src = src; });
    await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
    status("התמונה הועתקה", "ok");
  } catch (e) { status("הדפדפן חסם העתקה: השתמשי בהורדה", "err"); }
}
function promptOf(o) {
  return `הדמיה פוטוריאליסטית של פתח ${o.id} ("${o.name}") בחומת החולות, טיילת משה דיין באשדוד. רוחב הפתח ${o.width} מטר.\n`
    + `הפתרון: ${o.rec}\n`
    + `חומרים: פלדת קורטן ובטון, באותה שפה של החומה הקיימת. הים התיכון ברקע, אור טבעי של אחר הצהריים.\n`
    + `לשמור על זווית הצילום, הקנה מידה והסביבה של התמונה המצורפת. אנשים בקנה מידה אמיתי, בלי טקסט ובלי לוגו.`;
}
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); status("הפרומפט הועתק", "ok"); } catch (e) { window.prompt("להעתקה:", t); }
}

/* ---------- שמירה בענן ---------- */
const saveEl = $("#save");
function status(t, cls) { saveEl.textContent = t; saveEl.className = "save " + (cls || ""); }
let saveT;
function save() {
  localStorage.setItem(LS, JSON.stringify(S));
  status("שומר...");
  clearTimeout(saveT);
  saveT = setTimeout(async () => {
    try {
      const r = await fetch(`${SB_URL}/rest/v1/hatayelet_state`, {
        method: "POST",
        headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ id: "main", data: S, updated_at: new Date().toISOString() })
      });
      if (!r.ok) throw new Error(r.status);
      status("נשמר בענן", "ok");
    } catch (e) { status("נשמר במכשיר בלבד", "err"); }
  }, 500);
}
async function load() {
  const local = localStorage.getItem(LS);
  if (local) try { S = JSON.parse(local); } catch (e) {}
  try {
    const r = await fetch(`${SB_URL}/rest/v1/hatayelet_state?id=eq.main&select=data,updated_at`, { headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}` } });
    const rows = await r.json();
    if (rows?.[0]?.data?.openings) { S = rows[0].data; status("מסונכרן עם הענן", "ok"); }
    else status("נתוני מקור", "ok");
  } catch (e) { status("לא מחובר, עובד מקומית", "err"); }
  if ((S.version || 0) < window.SEED.version) {
    // גרסת נתונים חדשה: מתחילים מהמקור, אבל שומרים מיקום שדויק ידנית
    const old = S; S = clone(window.SEED);
    if (old.geoEdited && old.wall) {
      S.wall = old.wall; S.geoEdited = old.geoEdited;
      (old.openings || []).forEach(oo => { const n = S.openings.find(x => x.id === oo.id); if (n && oo.lat) { n.lat = oo.lat; n.lng = oo.lng; } });
    }
    // טקסטים שנערכו נשמרים גם בגרסה החדשה
    if (old.texts) S.texts = old.texts;
    if (old.alts) S.alts = old.alts;
    (old.materials || []).filter(m => m.user).forEach(m => S.materials.push(m));
    if (old.edits) { S.edits = old.edits; Object.entries(old.edits).forEach(([k, v]) => { try { setP(k, v); } catch (e) {} }); }
    save();
  }
}

/* ---------- חישובים ---------- */
function stats() {
  const o = S.openings;
  const total = o.reduce((a, x) => a + Number(x.width || 0), 0);
  const by = st => o.filter(x => x.status === st);
  const doneM = by("done").reduce((a, x) => a + Number(x.width), 0);
  const known = o.reduce((a, x) => a + (Number(x.cost) || 0), 0);
  return { total, done: by("done").length, design: by("design").length, planned: by("planned").length, open: by("open").length, doneM, known };
}
const stColor = st => S.statuses[st]?.color || "#999";
const stLabel = st => S.statuses[st]?.label || st;
const solName = id => S.solutions.find(s => s.id === id)?.name || "";
const sumW = () => S.openings.reduce((a, x) => a + Number(x.width || 0), 0);

/* ---------- מחשבון החלופות ---------- */
const PRESETS = {
  flag: { name: "חלופה א: עמדת דגל", pick: { 1: "musicians", 2: "pilot", 3: "none", 4: "none", 5: "none" } },
  flow: { name: "חלופה ב: רצף פשוט", pick: { 1: "frame", 2: "pilot", 3: "gallery", 4: "frame", 5: "laser" } },
  plan: { name: "התכנון הנוכחי", pick: null }
};
function presetPick(k) { return PRESETS[k].pick || Object.fromEntries(S.openings.map(o => [o.id, o.solution])); }
// עלות פתח אחד לפי הפתרון שנבחר. פתח שכבר בוצע באותו פתרון לא עולה עוד.
function costOf(o, solId) {
  if (!solId || solId === "none") return { amt: 0, src: "" };
  const qo = S.budget.quotes.find(x => x.opening === o.id);
  if (o.status === "done" && o.solution === solId) return { amt: 0, src: qo ? `מומש · הצעה ${qo.stage}` : "בוצע", k: "fact", done: true };
  const s = S.solutions.find(x => x.id === solId); if (!s?.price) return { amt: 0, src: "" };
  const p = s.price;
  if (p.quote) {
    const pq = S.budget.quotes.find(x => x.id === p.quote);
    const fits = !p.maxW || o.width <= p.maxW;
    if (!fits) return { amt: 0, src: `הפיילוט מתאים לפתח עד ${p.maxW} מ'`, missing: true };
    if (!pq?.amount) return { amt: 0, src: "ממתין לסכום הפיילוט", missing: true };
    return { amt: Number(pq.amount), src: `מחיר בפועל, הצעה ${pq.stage}`, k: "fact" };
  }
  const amt = p.perM ? Math.ceil(o.width / p.unitM) * p.perM : p.fixed;
  const q = qo && qo.status !== "done" && solId === "musicians" ? qo : null;
  return { amt, src: q ? `הצעה ${q.stage}, ${q.vendor.split(" (")[0]}` : "אומדן 2025", k: q ? "fact" : "interp", units: p.perM ? Math.ceil(o.width / p.unitM) : 0 };
}
function calcTotal(pick) {
  let sum = 0, closed = 0, missing = 0;
  S.openings.forEach(o => { const id = pick[o.id]; if (id && id !== "none") closed += Number(o.width); const c = costOf(o, id); sum += c.amt; if (c.missing) missing++; });
  const repair = sumW() * (S.wallRepairPerM || 0);
  return { sum, repair, total: sum + repair, closed, open: sumW() - closed, missing };
}

/* ---------- מפת לוויין ---------- */
const DEG = lat => ({ lat: 1 / 111320, lng: 1 / (111320 * Math.cos(lat * Math.PI / 180)) });
// המקטע של כל פתח לאורך קו החומה, באורך הרוחב שלו במטרים
function segOf(o) {
  const w = S.wall, d = DEG(o.lat); let best = null, bd = Infinity;
  for (let i = 0; i < w.length - 1; i++) {
    const [a, b] = [w[i], w[i + 1]];
    const ax = (a[1] - o.lng) / d.lng, ay = (a[0] - o.lat) / d.lat, bx = (b[1] - o.lng) / d.lng, by = (b[0] - o.lat) / d.lat;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy)));
    const dist = Math.hypot(ax + t * dx, ay + t * dy);
    if (dist < bd) { bd = dist; const L = Math.hypot(dx, dy); best = [dx / L, dy / L]; }
  }
  const h = o.width / 2;
  return [[o.lat - best[1] * h * d.lat, o.lng - best[0] * h * d.lng], [o.lat + best[1] * h * d.lat, o.lng + best[0] * h * d.lng]];
}
// נקודה הקרובה ביותר על קו החומה, כדי שפתח שהוזז יישב על הקו
function snapToWall(lat, lng) {
  const w = S.wall, d = DEG(lat); let best = [lat, lng], bd = Infinity;
  for (let i = 0; i < w.length - 1; i++) {
    const ax = (w[i][1] - lng) / d.lng, ay = (w[i][0] - lat) / d.lat, bx = (w[i + 1][1] - lng) / d.lng, by = (w[i + 1][0] - lat) / d.lat;
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1)));
    const px = ax + t * dx, py = ay + t * dy, dist = Math.hypot(px, py);
    if (dist < bd) { bd = dist; best = [lat + py * d.lat, lng + px * d.lng]; }
  }
  return best.map(r6);
}
const r6 = v => Math.round(v * 1e6) / 1e6;
let geoEdit = false, geoBackup = null;
function geoStart() { geoBackup = clone({ wall: S.wall, o: S.openings.map(o => [o.lat, o.lng]) }); geoEdit = true; keepScroll = true; render(); }
function geoCancel() { S.wall = geoBackup.wall; S.openings.forEach((o, i) => { [o.lat, o.lng] = geoBackup.o[i]; }); geoEdit = false; keepScroll = true; render(); }
function geoSave() { S.geoEdited = new Date().toISOString().slice(0, 10); geoEdit = false; save(); keepScroll = true; render(); }

function mountMap(mode) {
  const el = $("#lmap");
  if (lmap) { lmap.remove(); lmap = null; }
  if (!el || !window.L) return;
  const m = L.map(el, { zoomControl: true, attributionControl: true, scrollWheelZoom: true, maxZoom: 20, doubleClickZoom: !geoEdit });
  lmap = m;
  const bounds = L.latLngBounds(S.wall), saved = ui.view[mode];
  if (saved) m.setView(saved.c, saved.z, { animate: false });
  else {
    m.setView([31.80, 34.66], 13, { animate: false });
    setTimeout(() => lmap === m && m.flyToBounds(bounds, { padding: [50, 50], maxZoom: 19, duration: 2.4 }), 500);
  }
  L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    { maxNativeZoom: 19, maxZoom: 20, attribution: "Esri World Imagery" }).addTo(m);
  L.control.scale({ metric: true, imperial: false, position: "bottomleft" }).addTo(m);
  L.marker([31.8015, 34.6300], { interactive: false, icon: L.divIcon({ className: "sea-tag", html: "הים התיכון", iconSize: null }) }).addTo(m);
  const lay = L.layerGroup().addTo(m);

  const draw = () => {
    lay.clearLayers();
    const wallLine = L.polyline(S.wall, { color: geoEdit ? "#FFE36E" : "#F4EDE2", weight: geoEdit ? 4 : 5, opacity: .95, dashArray: geoEdit ? "8 6" : null }).addTo(lay);
    S.openings.forEach(o => {
      const col = mode === "problem" ? "#D9452B" : stColor(o.status);
      L.polyline(segOf(o), { color: "#fff", weight: 15, opacity: .9, lineCap: "butt", interactive: false }).addTo(lay);
      const seg = L.polyline(segOf(o), { color: col, weight: 11, opacity: 1, lineCap: "butt" }).addTo(lay);
      const sel = mode === "track" && o.id === ui.sel;
      seg.bindTooltip(`<b>${o.id}</b> · ${o.width} מ'`, { permanent: true, direction: "right", offset: [geoEdit ? 20 : 12, 0], className: "otip" + (sel ? " sel" : "") });
      if (geoEdit) {
        // פתח נגרר, ונצמד לקו החומה בשחרור
        const h = L.marker([o.lat, o.lng], { draggable: true, zIndexOffset: 1000, icon: L.divIcon({ className: "geo-o", html: String(o.id), iconSize: [26, 26] }) }).addTo(lay);
        h.on("dragend", () => { const p = h.getLatLng(); [o.lat, o.lng] = snapToWall(p.lat, p.lng); draw(); });
      } else {
        const hit = L.circleMarker([o.lat, o.lng], { radius: 16, opacity: 0, fillOpacity: 0 }).addTo(lay);
        const pick = () => { if (mode === "track") { ui.sel = o.id; render(); } else flyTo(o.id); };
        seg.on("click", pick); hit.on("click", pick);
      }
    });
    if (!geoEdit) return;
    // נקודות הקו: גרירה מזיזה, לחיצה כפולה מוחקת
    S.wall.forEach((pt, i) => {
      const v = L.marker(pt, { draggable: true, icon: L.divIcon({ className: "geo-v", iconSize: [14, 14] }) }).addTo(lay);
      v.on("drag", () => { const p = v.getLatLng(); S.wall[i] = [r6(p.lat), r6(p.lng)]; wallLine.setLatLngs(S.wall); });
      v.on("dragend", draw);
      v.on("dblclick", e => { L.DomEvent.stop(e); if (S.wall.length > 2) { S.wall.splice(i, 1); draw(); } });
    });
    // נקודת אמצע: לחיצה מוסיפה נקודה חדשה לקו
    for (let i = 0; i < S.wall.length - 1; i++) {
      const mid = [r6((S.wall[i][0] + S.wall[i + 1][0]) / 2), r6((S.wall[i][1] + S.wall[i + 1][1]) / 2)];
      const mm = L.marker(mid, { icon: L.divIcon({ className: "geo-m", iconSize: [10, 10] }) }).addTo(lay);
      mm.on("click", () => { S.wall.splice(i + 1, 0, mid); draw(); });
    }
  };
  draw();

  // כפתור הדיוק על המפה
  const Ctl = L.Control.extend({ options: { position: "topright" }, onAdd() {
    const d = L.DomUtil.create("div", "geo-ctl");
    d.setAttribute("dir", "rtl");
    d.innerHTML = geoEdit
      ? `<p><b>דיוק המיקום.</b> גוררים נקודה לבנה כדי להזיז את קו החומה. לחיצה על נקודה קטנה מוסיפה נקודה, ולחיצה כפולה על נקודה מוחקת אותה. גוררים מספר פתח כדי להזיז אותו לאורך הקו.</p><div><button data-geo="save" class="primary">שמירה קבועה</button><button data-geo="cancel">ביטול</button></div>`
      : `<button data-geo="start">דיוק מיקום הקו והפתחים</button>`;
    L.DomEvent.disableClickPropagation(d); L.DomEvent.disableScrollPropagation(d);
    d.addEventListener("click", e => { const g = e.target.closest("[data-geo]")?.dataset.geo; if (g === "start") geoStart(); else if (g === "save") geoSave(); else if (g === "cancel") geoCancel(); });
    return d;
  } });
  m.addControl(new Ctl());
  m.on("moveend", () => { ui.view[mode] = { c: m.getCenter(), z: m.getZoom() }; });
}
function flyTo(id) {
  const o = S.openings.find(x => x.id === id); if (!o || !lmap) return;
  lmap.flyTo([o.lat, o.lng], 20, { duration: 1.2 });
  document.querySelectorAll("[data-fly]").forEach(b => b.classList.toggle("on", +b.dataset.fly === id));
}

/* ---------- ניווט ---------- */
function renderTabs() {
  $("#tabs").innerHTML = TABS.map(([id, t]) => `<button data-go="${id}" ${ui.tab === id ? 'aria-current="page"' : ""}>${t}</button>`).join("");
}
function go(tab) {
  if (!TABS.some(t => t[0] === tab)) tab = "cover";
  ui.tab = tab;
  if (location.hash !== "#" + tab) history.replaceState(null, "", "#" + tab);
  render();
}
let keepScroll = false;
function render() {
  renderTabs();
  app.innerHTML = VIEWS[ui.tab]();
  bindEditable();
  const i = TABS.findIndex(t => t[0] === ui.tab);
  $("#presentPos").textContent = `${i + 1} / ${TABS.length}  ${TABS[i][1]}`;
  if (ui.tab === "budget") requestAnimationFrame(() => document.querySelectorAll(".bb span").forEach(s => s.style.width = s.dataset.w));
  mountMap(ui.tab === "mission" ? "problem" : ui.tab === "map" ? "track" : null);
  if (!keepScroll) window.scrollTo(0, 0);
  keepScroll = false;
}

/* ---------- מסכים ---------- */
const VIEWS = {
cover() {
  const st = stats();
  return `<section class="cover">
    <img class="bg" src="assets/img/render-frame.jpg" alt="הדמיה: מרפסת לנגני הרחוב">
    <div class="cover-cap">${T("cover.cap", "מרפסת לנגני הרחוב")}<small>${T("cover.capNote", "הדמיה, פתח 1")}</small></div>
    <div class="cover-in">
      <div>
        <div class="kicker" style="color:#E9B48F">${ed("meta.place")}</div>
        <h1>${ed("meta.title")}</h1>
        <div class="sub">${ed("meta.vision")}</div>
        <div class="haiku">${T("cover.haiku", "חומה של חול<br>חמישה פתחים בה<br>הים מחכה")}</div>
        <div class="cta"><button class="btn" data-go="mission">${T("cover.b1", "הבעיה")}</button><button class="btn" data-go="vision">${T("cover.b2", "הפתרון")}</button><button class="btn" data-act="present">${T("cover.b3", "מצב מצגת")}</button></div>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${S.openings.length}</b><span>${T("cover.k1", "פתחים בחומה")}</span></div>
        <div class="kpi"><b>${st.total} מ'</b><span>${T("cover.k2", "אורך כולל לסגירה")}</span></div>
        <div class="kpi"><b>${st.done} / ${S.openings.length}</b><span>${T("cover.k3", "פתחים שנסגרו")}</span></div>
        <div class="kpi"><b>${st.design}</b><span>${T("cover.k4", "עם הצעת מחיר")}</span></div>
      </div>
    </div></section>`;
},

mission() {
  const tw = sumW();
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("mission.kicker", "הבעיה, לפני הפתרון")}</div>
      <h1>${T("mission.h1a", "חמישה פתחים,")} <b>${tw} מטר</b>, ${T("mission.h1b", "<mark>החול נכנס לטיילת</mark>")}</h1>
      <p>${ed("meta.mandate")} ${T("mission.sub", "המיקום על המפה דויק ידנית. האורכים מהמצגת.")}</p></div>
      <button class="btn primary" data-go="process">${T("mission.next2", "לתהליך")}</button></div>
    <div class="problem">
      <div class="lmap-wrap"><div id="lmap" dir="ltr" aria-label="מפת לוויין של הטיילת והפתחים"></div>
        <div class="map-key"><span><i style="background:#D9452B"></i>${T("mission.key1", "פתח בחומה, באורך אמיתי")}</span><span><i style="background:#F4EDE2"></i>${T("mission.key2", "חומת החולות")}</span>${S.geoEdited ? `${kTag("fact")}<span>${T("mission.key3", "מיקום דויק ידנית")}, ${dateHe(S.geoEdited)}</span>` : `${kTag("assume")}<span>מיקום משוער</span>`}</div></div>
      <div class="problem-side">
        <div class="panel prob"><h3>${T("mission.probH", "מה קורה היום")}</h3>
          <p>${T("mission.prob1", "<b>החול נכנס</b> דרך הפתחים לטיילת ולשביל האופניים. ניקוי חוזר, מכשול לרוכבים.")}</p>
          <p>${T("mission.prob2", "אנשים <b>עוברים ולא נעצרים</b>: הטיילת ניצבת לים, לא פונה אליו.")}</p></div>
        <div class="olist">${S.openings.map((o, i) => `<div class="orow" role="button" tabindex="0" data-fly="${o.id}">
          <span class="fr"><img src="${o.photo}" alt="פתח ${o.id}, המצב הקיים"></span>
          <span class="on">${o.id}</span><span class="ow"><b>${ed(`openings.${i}.name`)} · ${o.width} מ'</b>${ed(`openings.${i}.now`)}</span></div>`).join("")}</div>
      </div>
    </div></section>`;
},

inspo() {
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("inspo.kicker", "השראה")}</div>
      <h1>${T("inspo.h1", "אם היה אפשר: <mark>הטיילת כטריבונה אל הים</mark>")}</h1>
      <p>${T("inspo.sub", "סרטון החזון, 17.2.2025. ממנו התחיל הרעיון.")}</p></div>
      <button class="btn primary" data-go="mission">${T("inspo.next", "לבעיה")}</button></div>
    <div class="inspo">
      <video class="vid" src="assets/video/im-haya-efshar.mp4" poster="assets/img/video-poster.jpg" controls preload="metadata" playsinline></video>
      <div class="inspo-side">
        <div class="haiku dark big">${T("cover.haiku", "חומה של חול<br>חמישה פתחים בה<br>הים מחכה")}</div>
        <p class="mute">${T("inspo.note", "השאלה שהסרטון שואל: מה אם החומה לא רק עוצרת חול, אלא מזמינה לעצור מול הים?")}</p>
      </div>
    </div></section>`;
},

process() {
  const lv = [
    { n: 1, ids: ["frame", "balcony", "bench"], img: "assets/img/frame-view.jpg", t: "<b>להתבונן</b>", d: "מסגור הנוף ומקום לשבת. מעורבות פסיבית." },
    { n: 2, ids: ["laser", "light"], img: "assets/img/frame-laser.jpg", t: "<b>לראות דרך</b>", d: "חיתוך לייזר ותאורה: רישום קבוע על הנוף." },
    { n: 3, ids: ["painting", "musicians", "tiles"], img: "assets/img/pilot-painting.jpg", t: "<b>ליצור</b>", d: "ציור, נגינה ואריחים: מעורבות פעילה." }
  ];
  return `<section class="view scroll">
    <div class="head"><div><div class="kicker">${T("proc.kicker", "תהליך")}</div>
      <h1>${T("proc.h1", "מחזון להחלטה: <mark>ארבעה צעדים</mark>")}</h1>
      <p>${T("proc.sub", "חזון, מטרה, כלים, ובסוף מה נדרש מראש העיר.")}</p></div>
      <button class="btn primary" data-go="vision">${T("proc.next", "לפתרון לכל פתח")}</button></div>
    <div class="steps">
      <div class="panel step"><span class="sn">1</span><h3>${T("vision.visionH", "החזון")}</h3><p class="big">${ed("meta.vision")}</p></div>
      <div class="panel step"><span class="sn">2</span><h3>${T("vision.goalH", "המטרה")}</h3><p class="big">${ed("meta.goal")}</p></div>
    </div>
    <div class="panel step sol"><span class="sn">3</span><h3>${T("proc.toolsH", "הכלים: שלוש רמות מעורבות בין האדם לסביבה")}</h3>
      <div class="levels">${lv.map(l => `<div class="level">
        <span class="fr" data-img="${l.img}" data-cap=""><img src="${l.img}" alt="" loading="lazy"></span>
        <h4><b class="ln">${l.n}</b> ${T("proc.l" + l.n, l.t)}</h4>
        <p>${T("proc.d" + l.n, l.d)}</p>
        <div class="parts">${l.ids.map(id => `<span>${esc(solName(id))}</span>`).join("")}</div></div>`).join("")}</div></div>
    <div class="panel step decision"><span class="sn">4</span><h3>${T("vision.decH", "מה נדרש מראש העיר")}</h3>
      <ol>${S.meta.decision.map((d, i) => `<li>${ed("meta.decision." + i)}</li>`).join("")}</ol></div>
  </section>`;
},

vision() {
  const ed_ = isEditing();
  return `<section class="view scroll">
    <div class="head"><div><div class="kicker">${T("vision.kicker", "הפתרון")}</div>
      <h1>${T("vision.h1", "מחסום לחול <mark>שמזמין לעצור</mark>")}</h1>
      <p>${T("vision.sub2", "מסגרת לכל פתח: המצב היום, חלופות לפתרון, והחלופה שנבחרה. אפשר להעלות חלופות חדשות ולבחור ביניהן.")}</p></div>
      <div class="legend">${PHASES.map(p => `<span><i style="background:${p.color}"></i>${p.label}</span>`).join("")}</div></div>
    <div class="ogrid">${S.openings.map((o, i) => { const ph = phaseOf(o), L = altsOf(o), pick = S.alts[o.id].pick, show = L.find(a => a.id === (ui.altView?.[o.id])) || afterOf(o); return `
      <article class="ocard" style="--ph:${ph.color}">
        <header><span class="onum" style="background:${ph.color}">${o.id}</span><h3>${ed(`openings.${i}.name`)}</h3><span class="ophase">${ph.label} · ${o.width} מ'</span></header>
        <div class="oimg"><span class="fr" data-img="${o.photo}" data-cap="פתח ${o.id}: המצב היום"><img src="${o.photo}" alt="פתח ${o.id}, המצב היום"></span>
          <div class="ocap"><span>${T("vision.before", "המצב היום")}</span><span class="oacts"><button data-copyimg="${o.id}">${T("vision.copy", "העתקת התמונה")}</button><a href="${o.photo}" download="petach-${o.id}.jpg">${T("vision.dl", "הורדה")}</a></span></div></div>
        <div class="oimg" data-drop="alt:${o.id}"><span class="fr ${show.id === pick ? "picked" : ""}" data-img="${esc(show.src)}" data-cap="פתח ${o.id}: ${esc(show.title)}"><img src="${esc(show.src)}" alt="פתח ${o.id}, ${esc(show.title)}">${show.id === pick ? `<em class="pk">${T("vision.picked", "החלופה שנבחרה")}</em>` : ""}</span>
          <div class="ocap"><span>${show.base ? T("alt.base", "השראה מהמצגת") : ed(`alts.${o.id}.list.${show.j}.title`)}</span><span class="oacts">${show.id !== pick ? `<button data-pickalt="${o.id}:${show.id}">${T("vision.pick", "בחירה כפתרון")}</button>` : ""}${show.base ? "" : `<button data-rmalt="${o.id}:${show.id}">${T("vision.remove", "הסרה")}</button>`}<button data-copyprompt="${o.id}">${T("vision.prompt", "פרומפט")}</button></span></div>
          <div class="alts">${L.map((a, k) => `<button class="${a.id === show.id ? "on" : ""} ${a.id === pick ? "pk" : ""}" data-viewalt="${o.id}:${a.id}" title="${esc(a.title)}"><img src="${esc(a.src)}" alt=""><i>${k === 0 ? "א" : "אבגדהוזחטי"[k] || k + 1}</i></button>`).join("")}<button class="add" data-addalt="${o.id}" title="הוספת חלופה">${T("vision.addAlt", "הוספת חלופה")}</button></div></div>
        <div class="orec"><h4>${T("vision.recH", "הפתרון המומלץ")}</h4><p>${ed(`openings.${i}.rec`)}</p>
          <div class="parts">${(o.parts || []).map(id => `<span>${esc(solName(id))}</span>`).join("")}</div></div>
        <div class="oideas"><h4>${T("vision.ideasH", "רעיונות")}</h4><ul>${(o.ideas || []).map((x, j) => `<li>${ed(`openings.${i}.ideas.${j}`)}</li>`).join("")}</ul>
          ${ed_ ? `<button class="mini" data-addidea="${i}">${T("vision.addIdea", "הוספת רעיון")}</button>` : ""}</div>
        <footer>${kTag("assume")} <span>${T("vision.assume", "הצעה לדיון")}</span><button class="mini" data-sel="${o.id}" data-goto="map">${T("vision.track", "למעקב")}</button></footer>
      </article>`; }).join("")}</div>
  </section>`;
},

map() {
  const st = stats();
  const o = S.openings.find(x => x.id === ui.sel) || S.openings[0];
  const idx = S.openings.indexOf(o);
  const img = afterOf(o), q = S.budget.quotes.find(x => x.id === o.quote || x.opening === o.id);
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("map.kicker", "מעקב")}</div>
      <h1>${T("map.h1a", "חמישה פתחים,")} <b>${st.total} מטר</b>, ${st.done} ${T("map.h1b", "נסגרו")}</h1>
      <p>${T("map.sub", "לחיצה על פתח, במפה או בסרגל, פותחת את הבעיה, הפתרון, העלות והצעד הבא.")}</p></div>
      <div class="legend">${Object.entries(S.statuses).map(([k, v]) => `<span><i style="background:${v.color}"></i>${ed(`statuses.${k}.label`)}</span>`).join("")}</div></div>
    <div class="mapview">
      <div class="map-col">
        <div class="lmap-wrap"><div id="lmap" dir="ltr" aria-label="מפת לוויין: מצב כל פתח"></div></div>
        <div class="panel strip">
          <div class="strip-top"><h3>${T("map.stripH", "רצף החומה, מדרום לצפון")}</h3><span class="legend">${T("map.stripNote", "רוחב כל מקטע לפי אורך הפתח. לחיצה בוחרת פתח.")}</span></div>
          <div class="track">${S.openings.map(x => `<button class="seg ${x.id === o.id ? "sel" : ""}" data-sel="${x.id}" style="flex:${x.width};background:${stColor(x.status)}" title="${esc(x.name)}">${x.id} · ${x.width} מ'</button>`).join("")}</div>
          <div class="progress"><span><b>${st.doneM} מ'</b> ${T("map.of", "מתוך")} ${st.total} מ' ${T("map.closed", "נסגרו")} (${Math.round(st.doneM / st.total * 100)}%)</span><span>${T("map.known", "אומדן ידוע לפתחים:")} <b>${money(st.known)}</b></span></div>
        </div>
      </div>
      <article class="panel detail">
        <div class="ba">
          <figure><span class="fr" data-img="${o.photo}" data-cap="פתח ${o.id}: הבעיה"><img src="${o.photo}" alt="פתח ${o.id}, הבעיה"></span><figcaption class="red">${T("map.before", "הבעיה: היום")}</figcaption></figure>
          <figure data-drop="alt:${o.id}"><span class="fr" data-img="${img.src}" data-cap="פתח ${o.id}: הפתרון"><img src="${img.src}" alt="פתח ${o.id}, הפתרון"></span><figcaption class="green">${T("map.after", "הפתרון")}${img.own ? "" : ` · ${T("map.inspo", "השראה")}`}</figcaption></figure>
        </div>
        <div class="body">
          <div><div class="w"><span class="tagc" style="background:${stColor(o.status)}">${esc(stLabel(o.status))}</span> פתח ${o.id} · ${o.width} מ' · ${esc(solName(o.solution))}</div>
          <h2>${ed(`openings.${idx}.name`)}</h2></div>
          <div class="status-pick edit-only">${Object.entries(S.statuses).map(([k, v]) => `<button data-status="${k}" class="${o.status === k ? "on" : ""}" style="${o.status === k ? `background:${v.color}` : ""}">${esc(v.label)}</button>`).join("")}</div>
          <dl class="row"><dt>${T("map.now", "היום")}</dt><dd>${ed(`openings.${idx}.now`)}</dd></dl>
          <dl class="row"><dt>${T("map.plan", "הפתרון")}</dt><dd>${ed(`openings.${idx}.plan`)}</dd></dl>
          <dl class="row"><dt>${T("map.cost", "עלות")}</dt><dd><span class="cost">${money(o.cost)}</span><span class="edit-only"> (${ed(`openings.${idx}.cost`)})</span><br><small class="w">${ed(`openings.${idx}.costNote`)}</small>
            ${q ? `<br><a class="qlink" href="${esc(q.url)}" target="_blank" rel="noopener">${T("map.quote", "להצעת המחיר")} ${q.stage} (${q.status === "done" ? T("map.qdone", "מומשה") : T("map.qopen", "מוצעת")})</a>` : ""}</dd></dl>
          <dl class="row"><dt>${T("map.owner", "אחריות")}</dt><dd>${ed(`openings.${idx}.owner`)}</dd></dl>
          <dl class="row"><dt>${T("map.nextH", "הצעד הבא")}</dt><dd><b>${ed(`openings.${idx}.next`)}</b></dd></dl>
          <div class="note">${kTag(o.k)} ${ed(`openings.${idx}.kNote`)}</div>
        </div>
      </article>
    </div></section>`;
},

solutions() {
  const used = id => S.openings.filter(o => (o.parts || [o.solution]).includes(id));
  const first = id => Math.min(...used(id).map(o => o.id), 99);
  const list = S.solutions.map((s, i) => ({ s, i })).filter(x => !x.s.calcOnly).sort((a, b) => first(a.s.id) - first(b.s.id) || a.i - b.i);
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("sol.kicker", "פתרונות היישום")}</div>
      <h1>${T("sol.h1a", "שפה אחת,")} <b>${list.length} ${T("sol.h1b", "רכיבים")}</b></h1>
      <p>${T("sol.sub", "פלדת קורטן ובטון: עמידים לרסס מלח, ממשיכים את קו החומה. מסודרים לפי מספר הפתח. שיוך רכיב לפתח הוא הצעה עד אישור אדריכלית העיר.")}</p></div></div>
    <div class="sol-grid">${list.map(({ s, i }) => `
      <div class="sol-card" role="button" tabindex="0" data-solgo="${s.id}">
        <span class="fr"><img src="${s.img}" alt="${esc(s.name)}" loading="lazy"></span>
        <h3>${ed(`solutions.${i}.name`)}</h3>
        <span class="meta">${ed(`solutions.${i}.sense`)} · ${ed(`solutions.${i}.level`)} · ${ed(`solutions.${i}.priceText`)}</span>
        <p>${ed(`solutions.${i}.text`)}</p>
        <span class="where">${used(s.id).length ? `${T("sol.in", "בפתח:")} <span class="chips">${used(s.id).map(o => `<i style="background:${stColor(o.status)}">${o.id}</i>`).join("")}</span>` : T("sol.none", "רכיב משלים, לא שויך לפתח")}</span>
      </div>`).join("")}
    </div></section>`;
},

budget() {
  const b = S.budget, pick = S.calc || presetPick("plan"), t = calcTotal(pick), tw = sumW();
  const closers = S.solutions.filter(x => x.closes);
  const alts = Object.entries(PRESETS).map(([k, p]) => ({ k, ...calcTotal(presetPick(k)) }));
  const max = Math.max(...alts.map(a => a.total), t.total, 1);
  const same = k => JSON.stringify(presetPick(k)) === JSON.stringify(pick);
  const editing = document.body.classList.contains("editing");
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("bud.kicker", "תקציב לפי פתח")}</div>
      <h1>${T("bud.h1", "כל פתח בנפרד: <mark>שתי חלופות להחלטה</mark>")}</h1>
      <p>${T("bud.sub", "הצעה אחת לכל פתח, לפי סדר הביצוע: הצעה 1 מומשה בפיילוט בפתח 2, והצעה 2 היא לפתח 1. שאר הפתחים לפי מחירי היחידה מהאומדן של 2025.")}</p></div>
      <button class="btn edit-only" data-act="addQuote">${T("bud.addQ", "הוספת הצעת מחיר")}</button></div>
    <div class="budget">
      <div class="panel calc">
        <div class="calc-top"><h3>${T("bud.calcH", "מחשבון החלופות")}</h3>
          <div class="presets">${Object.keys(PRESETS).map(k => `<div role="button" tabindex="0" data-preset="${k}" class="${same(k) ? "on" : ""}">${T("preset." + k, PRESETS[k].name)}</div>`).join("")}</div></div>
        <div class="tbl-wrap"><table class="ctable"><thead><tr><th>${T("bud.th1", "פתח")}</th><th class="n">${T("bud.th2", "רוחב")}</th><th>${T("bud.th3", "פתרון")}</th><th>${T("bud.th4", "מקור המחיר")}</th><th class="n">${T("bud.th5", "עלות")}</th></tr></thead>
        <tbody>${S.openings.map(o => { const c = costOf(o, pick[o.id]); return `<tr>
          <td><span class="onum" style="background:${stColor(o.status)}">${o.id}</span> <small class="mute">${esc(o.name || "")}</small></td><td class="n">${o.width} מ'</td>
          <td><select data-calc="${o.id}" aria-label="פתרון לפתח ${o.id}"><option value="none" ${pick[o.id] === "none" ? "selected" : ""}>נשאר פתוח</option>${closers.map(x => `<option value="${x.id}" ${pick[o.id] === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></td>
          <td class="src">${c.src}${c.units ? ` · ${c.units} יחידות של 3 מ'` : ""}${c.k ? kTag(c.k) : ""}</td>
          <td class="n">${pick[o.id] === "none" ? "<span class=mute>0</span>" : c.missing ? "<span class=red>חסר</span>" : c.done ? "מומש" : money(c.amt)}</td></tr>`; }).join("")}
          <tr class="sub"><td></td><td class="n">${tw} מ'</td><td>${T("bud.repair", "שיפוץ החומה הקיימת")}</td><td class="src">${T("bud.repairSrc", "אומדן 2025,")} ${money(S.wallRepairPerM)} ${T("bud.perM", "למטר")} ${kTag("interp")}</td><td class="n">${money(t.repair)}</td></tr></tbody>
        <tfoot><tr><td colspan="3">${T("bud.total", "סה\"כ לחלופה הזו")}</td><td class="src">${t.open ? `<span class="red">${t.open} מ' ${T("bud.open", "נשארים פתוחים")}</span>` : `<span class="green">${T("bud.allA", "כל")} ${tw} ${T("bud.allB", "המטרים נסגרים")}</span>`}</td><td class="n big">${money(t.total)}${t.missing ? `<br><small class="red">${T("bud.missing", "חסר סכום ל-")}${t.missing} ${t.missing > 1 ? "פתחים" : "פתח"}</small>` : ""}</td></tr></tfoot></table></div>
      </div>
      <div class="bside">
        <div class="panel compare">
          <h3>${T("bud.cmpH", "השוואת החלופות")}</h3>
          <div class="bars">${alts.map(a => `<div class="barrow"><div class="lbl"><span>${T("preset." + a.k, PRESETS[a.k].name)} · ${T("bud.closes", "נסגרים")} ${a.closed} מ' ${T("bud.of", "מתוך")} ${tw}</span><b>${money(a.total)}${a.missing ? "*" : ""}</b></div><div class="bb"><span data-w="${a.total / max * 100}%" style="width:0;background:${a.k === "flag" ? "var(--corten)" : a.k === "flow" ? "var(--green)" : "var(--sea)"}"></span></div></div>`).join("")}</div>
          <p class="insight">${T("bud.insight", "חלופה א נותנת <b>עמדה אחת חזקה</b> ומשאירה חלק מהחומה פתוחה. חלופה ב <b>סוגרת את כל החומה</b> בפחות כסף.")}</p>
          ${alts.some(a => a.missing) ? `<small class="mute">${T("bud.star", "* חסר סכום לפתח אחד או יותר, עד שתתקבל עלות הפיילוט.")}</small>` : ""}
        </div>
        <div class="quotes"><h3>${T("bud.qH", "הצעות מחיר: אחת לכל פתח")}</h3>
        ${b.quotes.map((x, i) => ({ x, i })).sort((a, c) => (a.x.stage || 9) - (c.x.stage || 9)).map(({ x, i }) => `<div class="quote-card ${x.status === "done" ? "done" : ""}">
          <span class="qh">${T("bud.q", "הצעה")} ${x.stage || "?"} · ${x.status === "done" ? T("bud.qdone", "מומשה") : T("bud.qopen", "מוצעת")} · ${T("bud.qo", "פתח")} ${x.opening || "?"}${x.opening ? ` (${S.openings.find(o => o.id === x.opening)?.width} מ')` : ""}</span>
          <b class="amt">${x.amount ? money(x.amount) : T("bud.noAmt", "סכום לא נמצא")}</b> ${x.amount && x.vat ? "כולל מע\"מ · " : ""}${dateHe(x.date)}
          ${editing ? `<button class="mini" data-editq="${x.id}">${T("bud.editQ", "עדכון סכום ופרטים")}</button>` : ""}<br>
          <b>${ed(`budget.quotes.${i}.vendor`)}</b><br>${ed(`budget.quotes.${i}.item`)}
          ${x.excl ? `<br><span class="red">${T("bud.excl", "לא כולל:")} ${ed(`budget.quotes.${i}.excl`)}</span>` : ""}${x.note ? `<br><span class="mute">${ed(`budget.quotes.${i}.note`)}</span>` : ""}
          ${x.url ? `<br><a href="${esc(x.url)}" target="_blank" rel="noopener">${T("bud.src", "למקור")}</a>` : ""}</div>`).join("")}</div>
        <details class="panel est" ${editing ? "open" : ""}><summary><span>${T("bud.estH", "אומדן כללי 2025, לכל החומה יחד")}</span><b>${money(b.estimateTotal)}</b></summary>
          <p class="mute">${T("bud.estNote", "זה אומדן כולל מהמצגת, לא לפי פתח. מחירי היחידה שלו משמשים את המחשבון.")}</p>
          <table><thead><tr><th>${T("bud.eth1", "רכיב")}</th><th class="n">${T("bud.eth2", "כמות")}</th><th class="n">${T("bud.eth3", "ליחידה")}</th><th class="n">${T("bud.eth4", "סה\"כ")}</th></tr></thead>
          <tbody>${b.estimate.map((r, i) => `<tr><td><b>${ed(`budget.estimate.${i}.item`)}</b>${r.detail || editing ? `<br><small class="mute">${ed(`budget.estimate.${i}.detail`)}</small>` : ""}</td><td class="n">${r.qty}</td><td class="n">${money(r.unit)}</td><td class="n">${money(r.total)}</td></tr>`).join("")}</tbody></table>
          <p class="mute">${ed("budget.estimateSource")}</p></details>
        <div class="note">${kTag("fact")} ${ed("budget.tabar")}</div>
      </div>
    </div></section>`;
},

timeline() {
  // ציר לפי לוח שנה: כל אירוע במיקום יחסי לתאריך שלו
  const today = new Date().toISOString().slice(0, 10);
  const editing = document.body.classList.contains("editing");
  const evs = S.timeline.map((e, i) => ({ ...e, i })).sort((a, b) => a.date.localeCompare(b.date));
  const d0 = new Date(evs[0].date.slice(0, 7) + "-01"), last = new Date([evs[evs.length - 1].date, today].sort().pop());
  const d1 = new Date(last.getFullYear(), last.getMonth() + 1, 1);
  const months = []; for (let d = new Date(d0); d < d1; d.setMonth(d.getMonth() + 1)) months.push(new Date(d));
  const MW = Math.max(44, Math.floor((Math.min(innerWidth, 1800) - 68 - 80 - 200) / months.length)), W = months.length * MW;
  const x = ds => { const d = new Date(ds); const mi = (d.getFullYear() - d0.getFullYear()) * 12 + d.getMonth() - d0.getMonth(); const dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); return (mi + (d.getDate() - 1) / dim) * MW; };
  // שיבוץ בנתיבים: מעל ומתחת לציר, בלי חפיפה
  const CW = 190, lanes = { up: [], down: [] };
  evs.forEach((e, k) => { const side = k % 2 ? "down" : "up"; const L = lanes[side]; const px = x(e.date); let l = L.findIndex(end => end < px - 8); if (l < 0) { l = L.length; L.push(0); } L[l] = px + CW; e.side = side; e.lane = l; e.px = px; });
  const MN = ["ינו", "פבר", "מרץ", "אפר", "מאי", "יוני", "יולי", "אוג", "ספט", "אוק", "נוב", "דצמ"];
  const done = S.timeline.filter(e => e.status === "done").length;
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("tl.kicker", "ציר זמן")}</div>
      <h1>${T("tl.h1a", "מרעיון לשטח:")} <b>${done} ${T("tl.h1b", "שלבים")}</b> ${T("tl.h1c", "מאחורינו")}</h1>
      <p>${T("tl.sub", "לפי לוח השנה: המרחק בין אירועים הוא הזמן שעבר. שלבים מתוכננים מסומנים בקו מקווקו.")}</p></div>
      <button class="btn edit-only" data-act="addEvent">${T("tl.add", "הוספת אירוע")}</button></div>
    <div class="cal-wrap"><div class="cal" style="width:${W + 220}px;height:max(100%, ${(Math.max(lanes.up.length, lanes.down.length)) * 240 + 120}px)">
      <span class="today" style="right:${x(today) + 40}px"><i>${T("tl.today", "היום")}</i></span>
      <div class="cal-axis" style="width:${W}px">
        ${months.map((m, k) => `<span class="mo ${m.getMonth() === 0 ? "jan" : ""}" style="right:${k * MW}px;width:${MW}px">${MN[m.getMonth()]}${m.getMonth() === 0 || k === 0 ? `<b>${m.getFullYear()}</b>` : ""}</span>`).join("")}
      </div>
      ${evs.map(e => `<div class="cev ${e.status} ${e.side}" style="right:${e.px}px;--lane:${e.lane}">
        <span class="pin" style="background:${e.status === "done" ? "var(--green)" : "var(--soft)"}"></span>
        <div class="card"><time>${dateHe(e.date)}</time>${kTag(e.k)}<h4>${ed(`timeline.${e.i}.title`)}</h4><p>${ed(`timeline.${e.i}.text`)}</p>
        ${editing ? `<button class="mini" data-editev="${e.i}">${T("tl.edit", "תאריך ומצב")}</button>` : ""}</div></div>`).join("")}
    </div></div></section>`;
},

materials() {
  const f = ui.mFilter, editing = document.body.classList.contains("editing");
  const list = S.materials.map((m, i) => ({ m, i })).filter(({ m }) => f === "all" || m.type === f).sort((a, b) => (b.m.date || "").localeCompare(a.m.date || ""));
  const thumb = m => m.thumb ? m.thumb : m.type === "image" ? imgSrc(m.url) : m.type === "video" ? "assets/img/video-poster.jpg" : "";
  return `<section class="view" data-drop="mat">
    <div class="head"><div><div class="kicker">${T("mat.kicker", "איסוף החומר")}</div>
      <h1>${T("mat.h1", "כל החומר במקום אחד:")} <b>${list.length} ${f === "all" ? "פריטים" : "מתוך " + S.materials.length}</b></h1>
      <p>${T("mat.sub", "מקנבה, מדרייב ומהמייל. תמונה וסרטון נפתחים כאן, השאר נפתח במקור.")}</p></div>
      <div class="filters">${[["all", "הכול"], ...Object.entries(MTYPES)].filter(([k]) => k === "all" || S.materials.some(m => m.type === k)).map(([k, v]) => `<button data-mf="${k}" class="${f === k ? "on" : ""}">${v} <small>${k === "all" ? S.materials.length : S.materials.filter(m => m.type === k).length}</small></button>`).join("")}<button data-act="addMatImg" class="addb">${T("mat.addImg", "הוספת תמונות")}</button><button data-act="addMat">${T("mat.add", "הוספת קישור")}</button></div></div>
    <div class="mgrid"><div class="mcard dropcard" role="button" tabindex="0" data-act="addMatImg"><span class="fr"><span class="dz">${T("drop.mat", "גוררים לכאן תמונות, מדביקים (Ctrl+V) או לוחצים להעלאה")}</span></span></div>${list.map(({ m, i }) => `<div class="mcard" role="link" tabindex="0" data-open="${esc(m.url)}" ${m.type === "image" || m.type === "video" ? `data-img="${esc(imgSrc(m.url))}" data-cap="${esc(m.title)}" data-type="${m.type}"` : ""}>
      ${thumb(m) ? `<span class="fr"><img src="${esc(thumb(m))}" alt="" loading="lazy"></span>` : `<span class="fr doc t-${m.type}"><span>${MTYPES[m.type] || m.type}</span></span>`}
      <span class="mt"><span class="ty">${MTYPES[m.type] || m.type}</span><span class="dt">${dateHe(m.date)}</span></span>
      <span class="ti">${ed(`materials.${i}.title`)}</span>
      ${editing ? `<span class="del" data-delm="${m.id}">מחיקה</span>` : ""}</div>`).join("")}</div>
  </section>`;
},

contacts() {
  const editing = document.body.classList.contains("editing");
  const fld = (c, i, k) => editing ? `<div class="ln">${ed(`contacts.${i}.${k}`)}</div>` : c[k] ? `<div class="ln"><a href="${k === "email" ? "mailto:" + esc(c.email) : "tel:" + esc(String(c.phone).split(",")[0].replace(/[^0-9+]/g, ""))}">${esc(c[k])}</a></div>` : "";
  return `<section class="view">
    <div class="head"><div><div class="kicker">${T("con.kicker", "אנשי קשר")}</div>
      <h1>${T("con.h1", "מי מחזיק את המשימה:")} <b>${S.contacts.length} ${T("con.h1b", "גורמים")}</b></h1>
      <p>${T("con.sub", "מקבלי החלטות, מבצעים וספקים.")}</p></div></div>
    <div class="people">${S.contacts.map((c, i) => `<div class="person">
      <h3>${ed(`contacts.${i}.name`)}${kTag(c.k === "assume" ? "assume" : "")}</h3><div class="role">${ed(`contacts.${i}.role`)}</div><div class="org">${ed(`contacts.${i}.org`)}</div>
      ${fld(c, i, "email")}${fld(c, i, "phone")}
      ${c.note || editing ? `<div class="nt">${ed(`contacts.${i}.note`)}</div>` : ""}
      ${editing ? `<button class="mini" data-editc="${i}">${T("con.more", "עוד פרטים ומחיקה")}</button>` : ""}</div>`).join("")}
      <button class="person add edit-only" data-act="addContact">${T("con.add", "הוספת איש קשר")}</button>
    </div></section>`;
}
};

/* ---------- עריכה: כל טקסט נשמר תוך כדי הקלדה ---------- */
const NUM = /\.(cost|width|amount)$/;
function commit(el, final) {
  if (el.dataset.t) {
    const v = cleanHtml(el.innerHTML);
    if ((S.texts ??= {})[el.dataset.t] !== v) { S.texts[el.dataset.t] = v; document.querySelectorAll(`[data-t="${el.dataset.t}"]`).forEach(x => x !== el && (x.innerHTML = v)); save(); }
    return;
  }
  const p = el.dataset.path; let v = el.textContent.replace(/\s+/g, " ").trim();
  if (NUM.test(p)) { if (!final) return; v = v === "" ? null : Number(v.replace(/[^0-9.]/g, "")) || null; }
  if (getP(p) !== v) { rec(p, v); save(); if (final && NUM.test(p)) { keepScroll = true; render(); } }
}
function bindEditable() {
  const on = isEditing();
  document.querySelectorAll("[data-path],[data-t]").forEach(el => {
    el.contentEditable = on ? "true" : "false";
    if (!on) return;
    let t;
    el.oninput = () => { clearTimeout(t); t = setTimeout(() => commit(el, false), 400); };
    el.onblur = () => { clearTimeout(t); commit(el, true); };
    el.onkeydown = e => { if (e.key === "Enter" && (el.dataset.path || !e.shiftKey)) { e.preventDefault(); if (el.dataset.t && e.shiftKey) return; el.blur(); } };
  });
  $("#editBtn").textContent = on ? "סיום עריכה" : "עריכה";
  $("#editNote").hidden = !on;
}
function drawer(title, fields, obj, onSave, onDel) {
  const d = $("#drawer");
  d.innerHTML = `<h3>${title}</h3><form>${fields.map(([k, l, t]) => `<label>${l}${t === "area" ? `<textarea name="${k}" rows="3">${esc(obj[k])}</textarea>` : t?.startsWith?.("sel:") ? `<select name="${k}">${t.slice(4).split("|").map(o => { const [v, lb] = o.split("="); return `<option value="${v}" ${obj[k] === v ? "selected" : ""}>${lb}</option>`; }).join("")}</select>` : `<input name="${k}" type="${t || "text"}" value="${esc(obj[k])}">`}</label>`).join("")}
    <div class="acts"><button class="btn primary">שמירה</button><button type="button" class="btn" data-x>ביטול</button>${onDel ? `<button type="button" class="btn" data-del style="color:var(--red)">מחיקה</button>` : ""}</div></form>`;
  d.hidden = false;
  const f = $("form", d);
  f.onsubmit = e => { e.preventDefault(); const o = Object.fromEntries(new FormData(f)); if ("amount" in o) o.amount = Number(o.amount) || 0; if ("opening" in o) o.opening = Number(o.opening) || null; onSave(o); d.hidden = true; save(); render(); };
  $("[data-x]", d).onclick = () => d.hidden = true;
  if (onDel) $("[data-del]", d).onclick = () => { onDel(); d.hidden = true; save(); render(); };
}
const KSEL = "sel:fact=עובדה|interp=פרשנות|assume=הנחה לאימות";
const ACTS = {
  edit() { document.activeElement?.blur?.(); document.body.classList.toggle("editing"); keepScroll = true; render(); },
  present() {
    const on = document.body.classList.toggle("present");
    $("#presentNav").hidden = !on;
    if (on) { document.body.classList.remove("editing"); document.documentElement.requestFullscreen?.().catch(() => {}); }
    else if (document.fullscreenElement) document.exitFullscreen();
    render();
  },
  export() {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: "application/json" }));
    a.download = `hatayelet-${new Date().toISOString().slice(0, 10)}.json`; a.click();
  },
  import() { $("#importFile").click(); },
  reset() { if (confirm("לשחזר את נתוני המקור? השינויים שנעשו יימחקו מהענן.")) { S = clone(window.SEED); save(); render(); } },
  addQuote() { drawer("הצעת מחיר חדשה", [["vendor", "ספק"], ["date", "תאריך", "date"], ["amount", "סכום בש\"ח", "number"], ["opening", "פתח (1 עד 5)", "number"], ["item", "תכולה", "area"], ["excl", "לא כולל"], ["url", "קישור למסמך"]], { date: new Date().toISOString().slice(0, 10), vat: true }, o => S.budget.quotes.push({ id: uid("q"), vat: true, ...o })); },
  addEvent() { drawer("אירוע חדש בציר הזמן", [["date", "תאריך", "date"], ["title", "כותרת"], ["text", "פירוט", "area"], ["status", "מצב", "sel:done=בוצע|planned=מתוכנן"], ["k", "רמת ידע", KSEL]], { date: new Date().toISOString().slice(0, 10), status: "planned", k: "fact" }, o => S.timeline.push(o)); },
  addMatImg() { ui.up = { kind: "mat" }; const u = $("#upImg"); u.multiple = true; u.value = ""; u.click(); },
  addMat() { drawer("פריט חדש לאוסף", [["title", "שם הפריט"], ["url", "קישור (קנבה, דרייב, תמונה)"], ["type", "סוג", "sel:" + Object.entries(MTYPES).map(([k, v]) => k + "=" + v).join("|")], ["date", "תאריך", "date"]], { type: "link", date: new Date().toISOString().slice(0, 10) }, o => S.materials.push({ id: uid("m"), ...o })); },
  addContact() { drawer("איש קשר חדש", CFIELDS, { k: "fact" }, o => S.contacts.push({ id: uid("c"), ...o })); }
};
const CFIELDS = [["name", "שם"], ["role", "תפקיד במשימה"], ["org", "גוף"], ["email", "דוא\"ל", "email"], ["phone", "טלפון"], ["note", "הערה", "area"], ["k", "רמת ידע", KSEL]];

/* ---------- אירועים ---------- */
document.addEventListener("click", e => {
  // בזמן עריכה, לחיצה על טקסט עורכת אותו ולא מנווטת
  if (isEditing() && e.target.closest('[contenteditable="true"]')) { if (e.target.closest("a")) e.preventDefault(); return; }
  const t = e.target.closest("[data-go],[data-act],[data-sel],[data-status],[data-solgo],[data-mf],[data-delm],[data-img],[data-editc],[data-editev],[data-dir],[data-fly],[data-preset],[data-editq],[data-copyimg],[data-copyprompt],[data-addalt],[data-viewalt],[data-pickalt],[data-rmalt],[data-addidea],[data-open]");
  if (!$("#menu").hidden && !e.target.closest("#menu,#logoBtn")) $("#menu").hidden = true;
  if (e.target.closest("#logoBtn")) { $("#menu").hidden = !$("#menu").hidden; return; }
  if (!t) return;
  const d = t.dataset;
  if (d.delm) { e.preventDefault(); e.stopPropagation(); S.materials = S.materials.filter(m => m.id !== d.delm); save(); render(); return; }
  if (d.go) { e.preventDefault(); go(d.go); }
  else if (d.act) { $("#menu").hidden = true; ACTS[d.act]?.(); }
  else if (d.copyimg) { const o = S.openings.find(x => x.id === +d.copyimg); copyImg(o.photo); }
  else if (d.copyprompt) { copyText(promptOf(S.openings.find(x => x.id === +d.copyprompt))); }
  else if (d.addalt) { ui.up = { kind: "alt", o: +d.addalt }; const u = $("#upImg"); u.multiple = false; u.value = ""; u.click(); }
  else if (d.viewalt) { const [oid, aid] = d.viewalt.split(":"); (ui.altView ??= {})[oid] = aid; keepScroll = true; render(); }
  else if (d.pickalt) { const [oid, aid] = d.pickalt.split(":"); altsOf({ id: +oid }); S.alts[oid].pick = aid; save(); keepScroll = true; render(); }
  else if (d.rmalt) { const [oid, aid] = d.rmalt.split(":"); if (confirm("להסיר את החלופה?")) { const a = S.alts[oid]; const x = a.list.find(z => z.id === aid); a.list = a.list.filter(z => z.id !== aid); if (a.pick === aid) a.pick = "base"; if (ui.altView) delete ui.altView[oid]; save(); keepScroll = true; render(); if (x?.src?.startsWith("img:")) putImg(x.src.slice(4), null); } }
  else if (d.addidea != null) { const i = +d.addidea, o = S.openings[i]; o.ideas = o.ideas || []; rec(`openings.${i}.ideas.${o.ideas.length}`, "רעיון חדש"); save(); keepScroll = true; render(); }
  else if (d.sel) { ui.sel = +d.sel; if (d.goto) go(d.goto); else { keepScroll = true; render(); } }
  else if (d.status) { const i = S.openings.findIndex(x => x.id === ui.sel); rec(`openings.${i}.status`, d.status); save(); keepScroll = true; render(); }
  else if (d.solgo) { const o = S.openings.find(x => (x.parts || [x.solution]).includes(d.solgo)); if (o) { ui.sel = o.id; go("map"); } else lightbox(S.solutions.find(s => s.id === d.solgo).img, solName(d.solgo)); }
  else if (d.img) { if (t.tagName === "A" && (e.metaKey || e.ctrlKey)) return; e.preventDefault(); lightbox(d.img, d.cap, d.type); }
  else if (d.open) { window.open(d.open, "_blank", "noopener"); }
  else if (d.mf) { ui.mFilter = d.mf; render(); }
  else if (d.editq) { const q = S.budget.quotes.find(x => x.id === d.editq); drawer(`עדכון הצעה ${q.stage || ""}`, [["amount", "סכום בש\"ח, כולל מע\"מ", "number"], ["date", "תאריך", "date"], ["vendor", "ספק"], ["item", "תכולה", "area"], ["excl", "לא כולל"], ["note", "הערה", "area"], ["url", "קישור למקור"]], q, o => { if (!o.amount) o.amount = null; else o.note = (o.note || "").replace(/ ?הסכום לא נמצא במקורות\./, ""); const qi = S.budget.quotes.indexOf(q); Object.entries(o).forEach(([k, v]) => rec(`budget.quotes.${qi}.${k}`, v)); }); }
  else if (d.editc != null) { const i = +d.editc; drawer("עדכון איש קשר", CFIELDS, S.contacts[i], o => Object.entries(o).forEach(([k, v]) => rec(`contacts.${i}.${k}`, v)), () => S.contacts.splice(i, 1)); }
  else if (d.editev != null) { const i = +d.editev; drawer("עדכון אירוע", [["date", "תאריך", "date"], ["title", "כותרת"], ["text", "פירוט", "area"], ["status", "מצב", "sel:done=בוצע|planned=מתוכנן"], ["k", "רמת ידע", KSEL]], S.timeline[i], o => Object.entries(o).forEach(([k, v]) => rec(`timeline.${i}.${k}`, v)), () => S.timeline.splice(i, 1)); }
  else if (d.dir) { step(+d.dir); }
  else if (d.fly) { flyTo(+d.fly); }
  else if (d.preset) { S.calc = { ...presetPick(d.preset) }; save(); keepScroll = true; render(); }
});
document.addEventListener("change", async e => {
  if (e.target.id === "upImg") { await onUpload([...e.target.files]); return; }
  const c = e.target.closest("[data-calc]"); if (!c) return;
  S.calc = { ...(S.calc || presetPick("plan")), [c.dataset.calc]: c.value }; save(); keepScroll = true; render();
});
// העלאת תמונות: חלופה לפתח, או תמונות לאוסף החומרים
async function onUpload(files, up = ui.up) {
  if (!up || !files.length) return;
  const today = new Date().toISOString().slice(0, 10);
  for (const f of files) {
    // קובץ: מוקטן ונשמר בענן. כתובת של תמונה מהרשת: נשמרת כקישור
    let src = null, ref;
    // תמונה מדף אחר: מנסים להעתיק אותה לענן, ואם האתר חוסם, נשמר קישור
    if (f.url) { try { const r = await fetch(f.url); if (!r.ok) throw 0; const bl = await r.blob(); if (!bl.type.startsWith("image/")) throw 0; src = await shrink(bl); } catch (_) { ref = f.url; } }
    else { try { src = await shrink(f); } catch (_) { alert("לא הצלחתי לקרוא את התמונה " + (f.name || "")); continue; } }
    if (up.kind === "alt") {
      const a = altsOf({ id: up.o }) && S.alts[up.o], key = uid("a" + up.o + "_");
      if (src) { await putImg(key, src); ref = "img:" + key; }
      a.list.push({ id: key, title: "חלופה " + "אבגדהוזחטי"[a.list.length + 1], src: ref });
      (ui.altView ??= {})[up.o] = key;
    } else {
      const key = uid("m_");
      if (src) { await putImg(key, src); ref = "img:" + key; }
      const nm = f.url ? decodeURIComponent(f.url.split("/").pop().split("?")[0]).slice(0, 60) : (f.name && !/^image\.\w+$/.test(f.name) ? f.name.replace(/\.[^.]+$/, "") : "תמונה " + dateHe(today));
      S.materials.push({ id: key, type: "image", user: true, title: (f.url ? nm.replace(/\.[^.]+$/, "") : nm) || "תמונה", url: ref, date: today, k: "fact" });
      ui.mFilter = "all";
    }
  }
  save(); keepScroll = true; render();
}
/* ---------- גרירה והדבקה של תמונות ---------- */
const upOf = el => { const d = el?.dataset.drop; if (!d) return null; return d === "mat" ? { kind: "mat" } : { kind: "alt", o: +d.split(":")[1] }; };
// תמונות מתוך גרירה או הדבקה: קבצים, או קישור לתמונה מדף אחר
function imagesFrom(dt) {
  const files = [...(dt.files || [])].filter(f => f.type.startsWith("image/"));
  if (!files.length && dt.items) [...dt.items].forEach(it => { if (it.kind === "file" && it.type.startsWith("image/")) { const f = it.getAsFile(); f && files.push(f); } });
  if (files.length) return files;
  const html = dt.getData?.("text/html") || "", m = html.match(/<img[^>]+src="([^"]+)"/i);
  const url = (m && m[1]) || (dt.getData?.("text/uri-list") || dt.getData?.("text/plain") || "").trim().split("\n")[0];
  return /^https?:\/\/\S+$/i.test(url) || /^data:image\//.test(url) ? [{ url }] : [];
}
let dropEl = null;
document.addEventListener("dragover", e => {
  const el = e.target.closest("[data-drop]"); if (!el) return;
  e.preventDefault(); e.dataTransfer.dropEffect = "copy";
  if (dropEl !== el) { dropEl?.classList.remove("over"); dropEl = el; el.classList.add("over"); }
});
document.addEventListener("dragleave", e => { if (dropEl && !dropEl.contains(e.relatedTarget)) { dropEl.classList.remove("over"); dropEl = null; } });
document.addEventListener("drop", e => {
  const el = e.target.closest("[data-drop]"); dropEl?.classList.remove("over"); dropEl = null;
  if (!el) return; e.preventDefault();
  const items = imagesFrom(e.dataTransfer);
  if (!items.length) { status("לא זוהתה תמונה בגרירה", "err"); return; }
  onUpload(items, upOf(el));
});
// הדבקה: לתוך המסגרת שהעכבר עליה, או לחומרים כשנמצאים בדף החומרים
let hoverDrop = null;
document.addEventListener("mouseover", e => { hoverDrop = e.target.closest("[data-drop]"); });
document.addEventListener("paste", e => {
  if (e.target.closest("input,textarea,[contenteditable='true']")) return;
  const items = imagesFrom(e.clipboardData); if (!items.length) return;
  const up = upOf(hoverDrop) || (ui.tab === "materials" ? { kind: "mat" } : ui.tab === "map" ? { kind: "alt", o: ui.sel } : null);
  if (!up) { status("כדי להדביק, עומדים עם העכבר על מסגרת", "err"); return; }
  e.preventDefault(); onUpload(items, up);
});
function lightbox(src, cap, type) {
  const l = $("#lightbox");
  const isV = type === "video" || /\.mp4$/i.test(src);
  l.innerHTML = (isV ? `<video src="${esc(src)}" controls autoplay playsinline></video>` : `<img src="${esc(src)}" alt="">`) + (cap ? `<p>${esc(cap)}</p>` : "");
  l.hidden = false;
  l.onclick = ev => { if (ev.target.tagName !== "VIDEO") { l.hidden = true; l.innerHTML = ""; } };
}
function step(dir) {
  const i = TABS.findIndex(t => t[0] === ui.tab);
  const n = Math.min(TABS.length - 1, Math.max(0, i - dir));
  go(TABS[n][0]);
}
document.addEventListener("keydown", e => {
  if (e.target.closest("input,textarea,select,[contenteditable='true']")) return;
  if ((e.key === "Enter" || e.key === " ") && e.target.matches('[role="button"],[role="link"]')) { e.preventDefault(); e.target.click(); return; }
  if (e.key === "Escape") { $("#lightbox").hidden = true; $("#drawer").hidden = true; $("#menu").hidden = true; if (document.body.classList.contains("present")) ACTS.present(); }
  else if (e.key === "ArrowLeft" || e.key === " " || e.key === "PageDown") { e.preventDefault(); step(-1); }
  else if (e.key === "ArrowRight" || e.key === "PageUp") { e.preventDefault(); step(1); }
  else if (e.key.toLowerCase() === "p") ACTS.present();
  else if (e.key.toLowerCase() === "e") ACTS.edit();
  else if (ui.tab === "map" && /^[1-5]$/.test(e.key)) { ui.sel = +e.key; render(); }
  else if (ui.tab === "mission" && /^[1-5]$/.test(e.key)) flyTo(+e.key);
});
$("#importFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { const d = JSON.parse(await f.text()); if (!d.openings) throw 0; S = d; save(); render(); } catch (_) { alert("הקובץ לא תקין."); }
};
window.addEventListener("hashchange", () => go(location.hash.slice(1)));

const _l = localStorage.getItem(LS); if (_l) try { S = JSON.parse(_l); } catch (e) {}
go(location.hash.slice(1) || "cover");
Promise.all([load(), loadImgs()]).then(() => render());
})();
