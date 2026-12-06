/* הפתחים בחומת החולות: ממשק מעקב והצגה. בלי ספריות ובלי בנייה. */
(() => {
const SB_URL = "https://cbhexpybdggwzyakgagd.supabase.co";
const SB_KEY = "sb_publishable_1KSwG6rqTzBSHmI2RxX6Fw_EEcuKzk3";
const LS = "hatayelet-state-v1";

const TABS = [
  ["cover", "כריכה"], ["mission", "הבעיה"], ["vision", "הפתרון"], ["map", "מעקב"], ["solutions", "רכיבים"],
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
function setP(path, v) { const ks = path.split("."); const last = ks.pop(); const o = ks.reduce((o, k) => o[k], S); o[last] = v; }
function ed(path, tag = "span", cls = "") {
  return `<${tag} class="${cls}" data-path="${path}">${esc(getP(path))}</${tag}>`;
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
  flag: { name: "חלופה א: עמדת דגל", pick: { 1: "musicians", 2: "painting", 3: "none", 4: "none", 5: "none" } },
  flow: { name: "חלופה ב: רצף פשוט", pick: { 1: "frame", 2: "painting", 3: "balcony", 4: "frame", 5: "laser" } },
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
    <img class="bg" src="assets/img/render-frame.jpg" alt="הדמיה: מסגרת קורטן ממסגרת את הים בשקיעה">
    <div class="cover-in">
      <div>
        <div class="kicker" style="color:#E9B48F">${esc(S.meta.place)}</div>
        <h1>${ed("meta.title")}</h1>
        <div class="sub">${ed("meta.vision")}</div>
        <div class="haiku">חומה של חול<br>חמישה פתחים בה<br>הים מחכה</div>
        <div class="cta"><button class="btn" data-go="mission">המשימה</button><button class="btn" data-go="map">למפת הפתחים</button><button class="btn" data-act="present">מצב מצגת</button></div>
      </div>
      <div class="kpis">
        <div class="kpi"><b>${S.openings.length}</b><span>פתחים בחומה</span></div>
        <div class="kpi"><b>${st.total} מ'</b><span>אורך כולל לסגירה</span></div>
        <div class="kpi"><b>${st.done} / ${S.openings.length}</b><span>פתחים שנסגרו</span></div>
        <div class="kpi"><b>${st.design}</b><span>עם הצעת מחיר</span></div>
      </div>
    </div></section>`;
},

mission() {
  const tw = sumW();
  return `<section class="view">
    <div class="head"><div><div class="kicker">הבעיה, לפני הפתרון</div>
      <h1>חמישה פתחים, <b>${tw} מטר</b>, <mark>החול נכנס לטיילת</mark></h1>
      <p>${ed("meta.mandate")} ${S.geoEdited ? "המיקום על המפה דויק ידנית." : "המיקום של כל פתח על המפה משוער, לפי תצלום האוויר במצגת."} האורכים מהמצגת.</p></div>
      <button class="btn primary" data-go="vision">לפתרון</button></div>
    <div class="problem">
      <div class="lmap-wrap"><div id="lmap" dir="ltr" aria-label="מפת לוויין של הטיילת והפתחים"></div>
        <div class="map-key"><span><i style="background:#D9452B"></i>פתח בחומה, באורך אמיתי</span><span><i style="background:#F4EDE2"></i>חומת החולות</span>${S.geoEdited ? `${kTag("fact")}<span>מיקום דויק ידנית, ${dateHe(S.geoEdited)}</span>` : `${kTag("assume")}<span>מיקום משוער</span>`}</div></div>
      <div class="problem-side">
        <div class="panel prob"><h3>מה קורה היום</h3>
          <p><b>החול נכנס</b> דרך הפתחים לטיילת ולשביל האופניים. ניקוי חוזר, מכשול לרוכבים.</p>
          <p>אנשים <b>עוברים ולא נעצרים</b>: הטיילת ניצבת לים, לא פונה אליו.</p></div>
        <div class="olist">${S.openings.map(o => `<button class="orow" data-fly="${o.id}">
          <span class="fr"><img src="${o.photo}" alt="פתח ${o.id}, המצב הקיים"></span>
          <span class="on">${o.id}</span><span class="ow"><b>${o.width} מ'</b>${esc(o.now)}</span></button>`).join("")}</div>
      </div>
    </div></section>`;
},

vision() {
  return `<section class="view">
    <div class="head"><div><div class="kicker">הפתרון</div>
      <h1>מחסום לחול <mark>שמזמין לעצור</mark></h1>
      <p>כל פתח הופך לעמדת שהייה באותה שפה: פלדת קורטן ובטון, עמידים לרסס מלח.</p></div>
      <button class="btn" data-go="budget">לשתי החלופות</button></div>
    <div class="mission">
      <div class="mission-main">
        <div class="triad">
          <div class="panel"><h3>החזון</h3><p>${ed("meta.vision")}</p></div>
          <div class="panel"><h3>המטרה</h3><p>${ed("meta.goal")}</p></div>
          <div class="panel sol"><h3>שלוש רמות מעורבות</h3>
            <div class="ladder">
              <div><b>1</b><span><b>להתבונן</b>: מסגור הנוף.</span></div>
              <div><b>2</b><span><b>לראות דרך</b>: חיתוך לייזר.</span></div>
              <div><b>3</b><span><b>ליצור</b>: ציור ונגינה.</span></div>
            </div></div>
        </div>
        <div class="senses">${[
          ["assets/img/pilot-painting.jpg", "ראייה: לצייר את הים", "הפיילוט בשטח, פתח 2"],
          ["assets/img/render-frame.jpg", "שמיעה: במה מול השקיעה", "הדמיה, פתח 1"],
          ["assets/img/moon-light.jpg", "תאורה: אירוע בערב", "גוף תאורה \"ירח\""]
        ].map(([src, t, c]) => `<button class="sense" data-img="${src}" data-cap="${esc(t)}"><span class="fr"><img src="${src}" alt="${esc(t)}"></span><b>${esc(t)}</b><small>${esc(c)}</small></button>`).join("")}</div>
      </div>
      <div class="mission-side">
        <video class="vid" src="assets/video/im-haya-efshar.mp4" poster="assets/img/video-poster.jpg" controls preload="metadata" playsinline></video>
        <div class="panel decision"><h3>מה נדרש מראש העיר</h3>
          <ol>${S.meta.decision.map((d, i) => `<li>${ed("meta.decision." + i)}</li>`).join("")}</ol></div>
      </div>
    </div></section>`;
},

map() {
  const st = stats();
  const o = S.openings.find(x => x.id === ui.sel) || S.openings[0];
  const idx = S.openings.indexOf(o);
  return `<section class="view">
    <div class="head"><div><div class="kicker">המפה</div>
      <h1>חמישה פתחים, <b>${st.total} מטר</b>, ${st.done} נסגרו</h1>
      <p>לחיצה על פתח פותחת את המצב הקיים, הפתרון, העלות והצעד הבא.</p></div>
      <div class="legend">${Object.entries(S.statuses).map(([k, v]) => `<span><i style="background:${v.color}"></i>${v.label}</span>`).join("")}</div></div>
    <div class="mapview">
      <div class="map-col">
        <div class="lmap-wrap"><div id="lmap" dir="ltr" aria-label="מפת לוויין: מצב כל פתח"></div></div>
        <div class="panel strip">
          <div class="strip-top"><h3>רצף החומה, מדרום לצפון</h3><span class="legend">רוחב כל מקטע לפי אורך הפתח</span></div>
          <div class="track">${S.openings.map(x => `<button class="seg ${x.id === o.id ? "sel" : ""}" data-sel="${x.id}" style="flex:${x.width};background:${stColor(x.status)}" title="${esc(x.title)}">${x.id} · ${x.width} מ'</button>`).join("")}</div>
          <div class="progress"><span><b>${st.doneM} מ'</b> מתוך ${st.total} מ' נסגרו (${Math.round(st.doneM / st.total * 100)}%)</span><span>אומדן ידוע לפתחים: <b>${money(st.known)}</b></span></div>
        </div>
      </div>
      <article class="panel detail">
        <div class="ph fr" data-img="${o.photo}" data-cap="פתח ${o.id}: המצב הקיים"><img src="${o.photo}" alt="פתח ${o.id}, המצב הקיים"><span class="tag" style="background:${stColor(o.status)}">${stLabel(o.status)}</span></div>
        <div class="body">
          <div><div class="w">פתח ${o.id} · ${o.width} מ' · ${esc(solName(o.solution))}</div>
          <h2>${ed(`openings.${idx}.title`)}</h2></div>
          <div class="status-pick edit-only">${Object.entries(S.statuses).map(([k, v]) => `<button data-status="${k}" class="${o.status === k ? "on" : ""}" style="${o.status === k ? `background:${v.color}` : ""}">${v.label}</button>`).join("")}</div>
          <dl class="row"><dt>היום</dt><dd>${ed(`openings.${idx}.now`)}</dd></dl>
          <dl class="row"><dt>הפתרון</dt><dd>${ed(`openings.${idx}.plan`)}</dd></dl>
          <dl class="row"><dt>עלות</dt><dd><span class="cost">${money(o.cost)}</span><span class="edit-only"> (${ed(`openings.${idx}.cost`)})</span><br><small class="w">${ed(`openings.${idx}.costNote`)}</small></dd></dl>
          <dl class="row"><dt>אחריות</dt><dd>${ed(`openings.${idx}.owner`)}</dd></dl>
          <dl class="row"><dt>הצעד הבא</dt><dd><b>${ed(`openings.${idx}.next`)}</b></dd></dl>
          <div class="note">${kTag(o.k)} ${ed(`openings.${idx}.kNote`)}</div>
        </div>
      </article>
    </div></section>`;
},

solutions() {
  const used = id => S.openings.filter(o => o.solution === id);
  return `<section class="view">
    <div class="head"><div><div class="kicker">פתרונות היישום</div>
      <h1>שפה אחת, <b>${S.solutions.filter(s => !s.calcOnly).length} רכיבים</b></h1>
      <p>פלדת קורטן ובטון: עמידים לרסס מלח, ממשיכים את קו החומה. שיוך רכיב לפתח הוא הנחה עד אישור אדריכלית העיר. לחיצה על רכיב מציגה את הפתח שלו.</p></div></div>
    <div class="sol-grid">${S.solutions.filter(s => !s.calcOnly).map((s, i) => `
      <button class="sol-card" data-solgo="${s.id}">
        <span class="fr"><img src="${s.img}" alt="${esc(s.name)}" loading="lazy"></span>
        <h3>${esc(s.name)}</h3>
        <span class="meta">${esc(s.sense)} · ${esc(s.level)} · ${esc(s.priceText || "")}</span>
        <p>${esc(s.text)}</p>
        <span class="where">${used(s.id).length ? `בפתח: <span class="chips">${used(s.id).map(o => `<i style="background:${stColor(o.status)}">${o.id}</i>`).join("")}</span>` : "רכיב משלים, לא שויך לפתח"}</span>
      </button>`).join("")}
    </div></section>`;
},

budget() {
  const b = S.budget, pick = S.calc || presetPick("plan"), t = calcTotal(pick), tw = sumW();
  const closers = S.solutions.filter(x => x.closes);
  const alts = Object.entries(PRESETS).map(([k, p]) => ({ k, name: p.name, ...calcTotal(presetPick(k)) }));
  const max = Math.max(...alts.map(a => a.total), t.total, 1);
  const same = k => JSON.stringify(presetPick(k)) === JSON.stringify(pick);
  return `<section class="view">
    <div class="head"><div><div class="kicker">תקציב לפי פתח</div>
      <h1>כל פתח בנפרד: <mark>שתי חלופות להחלטה</mark></h1>
      <p>הצעה אחת לכל פתח, לפי סדר הביצוע: הצעה 1 מומשה בפיילוט בפתח 2, והצעה 2 היא לפתח 1. שאר הפתחים לפי מחירי היחידה מהאומדן של 2025.</p></div>
      <button class="btn edit-only" data-act="addQuote">הוספת הצעת מחיר</button></div>
    <div class="budget">
      <div class="panel calc">
        <div class="calc-top"><h3>מחשבון החלופות</h3>
          <div class="presets">${Object.entries(PRESETS).map(([k, p]) => `<button data-preset="${k}" class="${same(k) ? "on" : ""}">${p.name}</button>`).join("")}</div></div>
        <div class="tbl-wrap"><table class="ctable"><thead><tr><th>פתח</th><th class="n">רוחב</th><th>פתרון</th><th>מקור המחיר</th><th class="n">עלות</th></tr></thead>
        <tbody>${S.openings.map(o => { const c = costOf(o, pick[o.id]); return `<tr>
          <td><span class="onum" style="background:${stColor(o.status)}">${o.id}</span></td><td class="n">${o.width} מ'</td>
          <td><select data-calc="${o.id}" aria-label="פתרון לפתח ${o.id}"><option value="none" ${pick[o.id] === "none" ? "selected" : ""}>נשאר פתוח</option>${closers.map(x => `<option value="${x.id}" ${pick[o.id] === x.id ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</select></td>
          <td class="src">${c.src}${c.units ? ` · ${c.units} יחידות של 3 מ'` : ""}${c.k ? kTag(c.k) : ""}</td>
          <td class="n">${pick[o.id] === "none" ? "<span class=mute>0</span>" : c.missing ? "<span class=red>חסר</span>" : c.done ? "מומש" : money(c.amt)}</td></tr>`; }).join("")}
          <tr class="sub"><td></td><td class="n">${tw} מ'</td><td>שיפוץ החומה הקיימת</td><td class="src">אומדן 2025, ${money(S.wallRepairPerM)} למטר ${kTag("interp")}</td><td class="n">${money(t.repair)}</td></tr></tbody>
        <tfoot><tr><td colspan="3">סה"כ לחלופה הזו</td><td class="src">${t.open ? `<span class="red">${t.open} מ' נשארים פתוחים</span>` : `<span class="green">כל ${tw} המטרים נסגרים</span>`}</td><td class="n big">${money(t.total)}${t.missing ? `<br><small class="red">חסר סכום ל-${t.missing} ${t.missing > 1 ? "פתחים" : "פתח"}</small>` : ""}</td></tr></tfoot></table></div>
      </div>
      <div class="bside">
        <div class="panel compare">
          <h3>השוואת החלופות</h3>
          <div class="bars">${alts.map(a => `<div class="barrow"><div class="lbl"><span>${a.name} · נסגרים ${a.closed} מ' מתוך ${tw}</span><b>${money(a.total)}</b></div><div class="bb"><span data-w="${a.total / max * 100}%" style="width:0;background:${a.k === "flag" ? "var(--corten)" : a.k === "flow" ? "var(--green)" : "var(--sea)"}"></span></div></div>`).join("")}</div>
          <p class="insight">חלופה א נותנת <b>עמדה אחת חזקה</b> ומשאירה ${alts[0].open} מ' פתוחים. חלופה ב <b>סוגרת את כל החומה</b> בפחות כסף.</p>
        </div>
        <div class="quotes"><h3>הצעות מחיר: אחת לכל פתח</h3>
        ${[...b.quotes].sort((x, y) => (x.stage || 9) - (y.stage || 9)).map(x => `<div class="quote-card ${x.status === "done" ? "done" : ""}" ${document.body.classList.contains("editing") ? `data-editq="${x.id}" style="cursor:pointer"` : ""}>
          <span class="qh">הצעה ${x.stage || "?"} · ${x.status === "done" ? "מומשה" : "מוצעת"} · פתח ${x.opening || "?"}${x.opening ? ` (${S.openings.find(o => o.id === x.opening)?.width} מ')` : ""}</span>
          <b class="amt">${x.amount ? money(x.amount) : `סכום לא נמצא<span class="edit-only mute" style="font-size:13px"> · לחיצה להזנה</span>`}</b> ${x.amount && x.vat ? "כולל מע\"מ · " : ""}${dateHe(x.date)}<br>
          <b>${esc(x.vendor)}</b><br>${esc(x.item)}
          ${x.excl ? `<br><span class="red">לא כולל: ${esc(x.excl)}</span>` : ""}${x.note ? `<br><span class="mute">${esc(x.note)}</span>` : ""}
          ${x.url ? `<br><a href="${esc(x.url)}" target="_blank" rel="noopener">למקור</a>` : ""}</div>`).join("")}</div>
        <details class="panel est"><summary><span>אומדן כללי 2025, לכל החומה יחד</span><b>${money(b.estimateTotal)}</b></summary>
          <p class="mute">זה אומדן כולל מהמצגת, לא לפי פתח. מחירי היחידה שלו משמשים את המחשבון.</p>
          <table><thead><tr><th>רכיב</th><th class="n">כמות</th><th class="n">ליחידה</th><th class="n">סה"כ</th></tr></thead>
          <tbody>${b.estimate.map(r => `<tr><td><b>${esc(r.item)}</b>${r.detail ? `<br><small class="mute">${esc(r.detail)}</small>` : ""}</td><td class="n">${r.qty}</td><td class="n">${money(r.unit)}</td><td class="n">${money(r.total)}</td></tr>`).join("")}</tbody></table>
          <p class="mute">${esc(b.estimateSource)}</p></details>
        <div class="note">${kTag("fact")} ${esc(b.tabar)}</div>
      </div>
    </div></section>`;
},

timeline() {
  const today = new Date().toISOString().slice(0, 10);
  const evs = [...S.timeline.map((e, i) => ({ ...e, i })), { date: today, today: true }].sort((a, b) => a.date.localeCompare(b.date));
  const done = S.timeline.filter(e => e.status === "done").length;
  return `<section class="view">
    <div class="head"><div><div class="kicker">ציר זמן</div>
      <h1>מרעיון לשטח: <b>${done} שלבים</b> מאחורינו</h1>
      <p>מפברואר 2025 ועד היום. שלבים מתוכננים מסומנים בקו מקווקו.</p></div>
      <button class="btn edit-only" data-act="addEvent">הוספת אירוע</button></div>
    <div class="tl-wrap"><div class="tl">${evs.map(e => e.today
      ? `<div class="ev today"><span class="dot" style="background:var(--red)"></span><span class="today-lbl">היום</span></div>`
      : `<div class="ev ${e.status}" ${document.body.classList.contains("editing") ? `data-editev="${e.i}"` : ""}><span class="dot" style="background:${e.status === "done" ? "var(--green)" : "var(--soft)"}"></span>
        <div class="card"><time>${dateHe(e.date)}</time>${kTag(e.k)}<h4>${esc(e.title)}</h4><p>${esc(e.text)}</p></div></div>`).join("")}
    </div></div></section>`;
},

materials() {
  const f = ui.mFilter;
  const list = S.materials.filter(m => f === "all" || m.type === f).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const thumb = m => m.thumb ? m.thumb : m.type === "image" ? m.url : m.type === "video" ? "assets/img/video-poster.jpg" : "";
  return `<section class="view">
    <div class="head"><div><div class="kicker">איסוף החומר</div>
      <h1>כל החומר במקום אחד: <b>${list.length} ${f === "all" ? "פריטים" : "מתוך " + S.materials.length}</b></h1>
      <p>מקנבה, מדרייב ומהמייל. תמונה וסרטון נפתחים כאן, השאר נפתח במקור.</p></div>
      <div class="filters">${[["all", "הכול"], ...Object.entries(MTYPES)].filter(([k]) => k === "all" || S.materials.some(m => m.type === k)).map(([k, v]) => `<button data-mf="${k}" class="${f === k ? "on" : ""}">${v} <small>${k === "all" ? S.materials.length : S.materials.filter(m => m.type === k).length}</small></button>`).join("")}<button data-act="addMat">הוספה</button></div></div>
    <div class="mgrid">${list.map(m => `<a class="mcard" href="${esc(m.url)}" target="_blank" rel="noopener" ${m.type === "image" || m.type === "video" ? `data-img="${esc(m.url)}" data-cap="${esc(m.title)}" data-type="${m.type}"` : ""}>
      ${thumb(m) ? `<span class="fr"><img src="${esc(thumb(m))}" alt="" loading="lazy"></span>` : `<span class="fr doc t-${m.type}"><span>${MTYPES[m.type] || m.type}</span></span>`}
      <span class="mt"><span class="ty">${MTYPES[m.type] || m.type}</span><span class="dt">${dateHe(m.date)}</span></span>
      <span class="ti">${esc(m.title)}</span>
      <span class="del edit-only" data-delm="${m.id}">מחיקה</span></a>`).join("")}</div>
  </section>`;
},

contacts() {
  return `<section class="view">
    <div class="head"><div><div class="kicker">אנשי קשר</div>
      <h1>מי מחזיק את המשימה: <b>${S.contacts.length} גורמים</b></h1>
      <p>מקבלי החלטות, מבצעים וספקים. במצב עריכה לוחצים על כרטיס כדי לעדכן.</p></div></div>
    <div class="people">${S.contacts.map((c, i) => `<div class="person" ${document.body.classList.contains("editing") ? `data-editc="${i}" style="cursor:pointer"` : ""}>
      <h3>${esc(c.name)}${kTag(c.k === "assume" ? "assume" : "")}</h3><div class="role">${esc(c.role)}</div><div class="org">${esc(c.org)}</div>
      ${c.email ? `<div class="ln"><a href="mailto:${esc(c.email)}">${esc(c.email)}</a></div>` : ""}
      ${c.phone ? `<div class="ln"><a href="tel:${esc(c.phone.split(",")[0].replace(/[^0-9+]/g, ""))}">${esc(c.phone)}</a></div>` : ""}
      ${c.note ? `<div class="nt">${esc(c.note)}</div>` : ""}</div>`).join("")}
      <button class="person add edit-only" data-act="addContact">הוספת איש קשר</button>
    </div></section>`;
}
};

/* ---------- עריכה ---------- */
function bindEditable() {
  const on = document.body.classList.contains("editing");
  document.querySelectorAll("[data-path]").forEach(el => {
    el.contentEditable = on ? "true" : "false";
    el.onblur = () => {
      const p = el.dataset.path; let v = el.textContent.trim();
      if (/\.(cost|width)$/.test(p)) v = v === "" ? null : Number(v.replace(/[^0-9.]/g, ""));
      if (getP(p) !== v) { setP(p, v); save(); if (/\.(cost|width)$/.test(p)) render(); }
    };
  });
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
  edit() { document.body.classList.toggle("editing"); render(); },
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
  addMat() { drawer("פריט חדש לאוסף", [["title", "שם הפריט"], ["url", "קישור (קנבה, דרייב, תמונה)"], ["type", "סוג", "sel:" + Object.entries(MTYPES).map(([k, v]) => k + "=" + v).join("|")], ["date", "תאריך", "date"]], { type: "link", date: new Date().toISOString().slice(0, 10) }, o => S.materials.push({ id: uid("m"), ...o })); },
  addContact() { drawer("איש קשר חדש", CFIELDS, { k: "fact" }, o => S.contacts.push({ id: uid("c"), ...o })); }
};
const CFIELDS = [["name", "שם"], ["role", "תפקיד במשימה"], ["org", "גוף"], ["email", "דוא\"ל", "email"], ["phone", "טלפון"], ["note", "הערה", "area"], ["k", "רמת ידע", KSEL]];

/* ---------- אירועים ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-go],[data-act],[data-sel],[data-status],[data-solgo],[data-mf],[data-delm],[data-img],[data-editc],[data-editev],[data-dir],[data-fly],[data-preset],[data-editq]");
  if (!$("#menu").hidden && !e.target.closest("#menu,#logoBtn")) $("#menu").hidden = true;
  if (e.target.closest("#logoBtn")) { $("#menu").hidden = !$("#menu").hidden; return; }
  if (!t) return;
  const d = t.dataset;
  if (d.delm) { e.preventDefault(); e.stopPropagation(); S.materials = S.materials.filter(m => m.id !== d.delm); save(); render(); return; }
  if (d.go) { e.preventDefault(); go(d.go); }
  else if (d.act) { $("#menu").hidden = true; ACTS[d.act]?.(); }
  else if (d.sel) { ui.sel = +d.sel; render(); }
  else if (d.status) { const o = S.openings.find(x => x.id === ui.sel); o.status = d.status; save(); render(); }
  else if (d.solgo) { const o = S.openings.find(x => x.solution === d.solgo); if (o) { ui.sel = o.id; go("map"); } else lightbox(S.solutions.find(s => s.id === d.solgo).img, solName(d.solgo)); }
  else if (d.mf) { ui.mFilter = d.mf; render(); }
  else if (d.editq) { const q = S.budget.quotes.find(x => x.id === d.editq); drawer(`עדכון הצעה ${q.stage || ""}`, [["amount", "סכום בש\"ח, כולל מע\"מ", "number"], ["date", "תאריך", "date"], ["vendor", "ספק"], ["item", "תכולה", "area"], ["excl", "לא כולל"], ["note", "הערה", "area"], ["url", "קישור למקור"]], q, o => { if (!o.amount) o.amount = null; else o.note = (o.note || "").replace(/ ?הסכום לא נמצא במקורות\./, ""); Object.assign(q, o); }); }
  else if (d.editc != null) { const i = +d.editc; drawer("עדכון איש קשר", CFIELDS, S.contacts[i], o => Object.assign(S.contacts[i], o), () => S.contacts.splice(i, 1)); }
  else if (d.editev != null) { const i = +d.editev; drawer("עדכון אירוע", [["date", "תאריך", "date"], ["title", "כותרת"], ["text", "פירוט", "area"], ["status", "מצב", "sel:done=בוצע|planned=מתוכנן"], ["k", "רמת ידע", KSEL]], S.timeline[i], o => Object.assign(S.timeline[i], o), () => S.timeline.splice(i, 1)); }
  else if (d.dir) { step(+d.dir); }
  else if (d.fly) { flyTo(+d.fly); }
  else if (d.preset) { S.calc = { ...presetPick(d.preset) }; save(); keepScroll = true; render(); }
  else if (d.img) { if (t.tagName === "A" && (e.metaKey || e.ctrlKey)) return; e.preventDefault(); lightbox(d.img, d.cap, d.type); }
});
document.addEventListener("change", e => {
  const c = e.target.closest("[data-calc]"); if (!c) return;
  S.calc = { ...(S.calc || presetPick("plan")), [c.dataset.calc]: c.value }; save(); keepScroll = true; render();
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
load().then(() => render());
})();
