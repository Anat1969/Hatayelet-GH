/* הפתחים בחומת החולות: ממשק מעקב והצגה. בלי ספריות ובלי בנייה. */
(() => {
const SB_URL = "https://cbhexpybdggwzyakgagd.supabase.co";
const SB_KEY = "sb_publishable_1KSwG6rqTzBSHmI2RxX6Fw_EEcuKzk3";
const LS = "hatayelet-state-v1";

const TABS = [
  ["cover", "כריכה"], ["mission", "המשימה"], ["map", "המפה"], ["solutions", "פתרונות"],
  ["budget", "תקציב"], ["timeline", "ציר זמן"], ["materials", "חומרים"], ["contacts", "אנשי קשר"]
];
const K = { fact: "עובדה", interp: "פרשנות", assume: "הנחה לאימות" };
const MTYPES = { canva: "קנבה", drive: "דרייב", mail: "מייל", image: "תמונה", video: "סרטון", doc: "מסמך", link: "קישור" };

let S = clone(window.SEED);
let ui = { tab: "cover", sel: 2, solHi: null, mFilter: "all" };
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
  if ((S.version || 0) < window.SEED.version) S = clone(window.SEED);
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
function render() {
  renderTabs();
  app.innerHTML = VIEWS[ui.tab]();
  bindEditable();
  const i = TABS.findIndex(t => t[0] === ui.tab);
  $("#presentPos").textContent = `${i + 1} / ${TABS.length}  ${TABS[i][1]}`;
  if (ui.tab === "budget") requestAnimationFrame(() => document.querySelectorAll(".bb span").forEach(s => s.style.width = s.dataset.w));
  window.scrollTo(0, 0);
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
  return `<section class="view">
    <div class="head"><div><div class="kicker">המשימה</div>
      <h1>לסגור את החומה, <mark>ולפתוח אותה לים</mark></h1>
      <p>${ed("meta.mandate")}</p></div></div>
    <div class="mission">
      <div class="mission-main">
        <div class="triad">
          <div class="panel"><h3>החזון</h3><p>${ed("meta.vision")}</p></div>
          <div class="panel"><h3>המטרה</h3><p>${ed("meta.goal")}</p></div>
          <div class="panel"><h3>הקונספט</h3><p>כל פתח הופך לעמדת שהייה לתרבות.</p></div>
        </div>
        <div class="pb">
          <div class="panel prob"><h3>הבעיה: <b>תסמונת המעבר המהיר</b></h3>
            <p>חמישה פתחים בחומה: <b>החול נכנס</b> לטיילת ולשביל האופניים.</p>
            <p>אנשים עוברים, מצלמים ומסיימים. <b>דקות של עמידה</b>, זיכרון דהוי.</p></div>
          <div class="panel sol"><h3>הפתרון: <b>מחסום שמזמין לעצור</b></h3>
            <div class="ladder">
              <div><b>1</b><span><b>להתבונן</b>: מסגור הנוף, מעורבות פסיבית.</span></div>
              <div><b>2</b><span><b>לראות דרך</b>: חיתוך לייזר, רישום קבוע על הנוף.</span></div>
              <div><b>3</b><span><b>ליצור</b>: מתקני ציור ובמה לנגנים, מעורבות פעילה.</span></div>
            </div></div>
        </div>
        <div class="senses">
          <button class="sense" data-img="assets/img/pilot-painting.jpg" data-cap="ראייה: עמדת הציור, הפיילוט בשטח"><img src="assets/img/pilot-painting.jpg" alt=""><span>ראייה: לצייר את הים</span></button>
          <button class="sense" data-img="assets/img/render-musicians.jpg" data-cap="שמיעה: עמדת נגני הרחוב, הדמיה"><img src="assets/img/render-musicians.jpg" alt=""><span>שמיעה: במה מול השקיעה</span></button>
          <button class="sense" data-img="assets/img/moon-light.jpg" data-cap="תאורה: גוף תאורה &quot;ירח&quot;"><img src="assets/img/moon-light.jpg" alt=""><span>תאורה: אירוע בערב</span></button>
        </div>
      </div>
      <div class="mission-side">
        <div class="video"><video src="assets/video/im-haya-efshar.mp4" poster="assets/img/video-poster.jpg" controls preload="metadata" playsinline></video></div>
        <div class="panel decision"><h3>מה נדרש מראש העיר</h3>
          <ol>${S.meta.decision.map((d, i) => `<li>${ed("meta.decision." + i)}</li>`).join("")}</ol></div>
      </div>
    </div></section>`;
},

map() {
  const st = stats();
  const o = S.openings.find(x => x.id === ui.sel) || S.openings[0];
  const idx = S.openings.indexOf(o);
  const pts = S.openings.map(x => `${x.x},${x.y}`).join(" ");
  return `<section class="view">
    <div class="head"><div><div class="kicker">המפה</div>
      <h1>חמישה פתחים, <b>${st.total} מטר</b>, ${st.done} נסגרו</h1>
      <p>לחיצה על פתח פותחת את המצב הקיים, הפתרון, העלות והצעד הבא.</p></div>
      <div class="legend">${Object.entries(S.statuses).map(([k, v]) => `<span><i style="background:${v.color}"></i>${v.label}</span>`).join("")}</div></div>
    <div class="mapview">
      <div class="map-col">
        <div class="map">
          <img src="assets/img/aerial.jpg" alt="טיילת משה דיין מהאוויר">
          <span class="sea-label">הים התיכון</span>
          <svg class="route" viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="#fff" stroke-width=".5" stroke-dasharray="1.2 1" vector-effect="non-scaling-stroke" style="stroke-width:2"/></svg>
          ${S.openings.map(x => `<button class="pin ${x.status} ${x.id === o.id ? "sel" : ""}" style="left:${x.x}%;top:${x.y}%;background:${stColor(x.status)}" data-sel="${x.id}" data-w="${x.width} מ'" aria-label="פתח ${x.id}">${x.id}</button>`).join("")}
        </div>
        <div class="panel strip">
          <div class="strip-top"><h3>רצף החומה, מדרום לצפון</h3><span class="legend">רוחב כל מקטע לפי אורך הפתח</span></div>
          <div class="track">${S.openings.map(x => `<button class="seg ${x.id === o.id ? "sel" : ""}" data-sel="${x.id}" style="flex:${x.width};background:${stColor(x.status)}" title="${esc(x.title)}">${x.id} · ${x.width} מ'</button>`).join("")}</div>
          <div class="progress"><span><b>${st.doneM} מ'</b> מתוך ${st.total} מ' נסגרו (${Math.round(st.doneM / st.total * 100)}%)</span><span>אומדן ידוע לפתחים: <b>${money(st.known)}</b></span></div>
        </div>
      </div>
      <article class="panel detail">
        <div class="ph" data-img="${o.photo}" data-cap="פתח ${o.id}: המצב הקיים"><img src="${o.photo}" alt="פתח ${o.id}, המצב הקיים"><span class="tag" style="background:${stColor(o.status)}">${stLabel(o.status)}</span></div>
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
      <h1>שפה אחת, <b>${S.solutions.length} רכיבים</b>, שלוש רמות מעורבות</h1>
      <p>פלדת קורטן ובטון: עמידים לרסס מלח, ממשיכים את קו החומה. לחיצה על רכיב מציגה איפה הוא מתוכנן.</p></div></div>
    <div class="sol-grid">${S.solutions.map((s, i) => `
      <button class="sol-card ${i === 0 ? "lead" : ""}" data-solgo="${s.id}">
        <div class="im"><img src="${s.img}" alt="${esc(s.name)}" loading="lazy"></div>
        <div class="tx"><h3>${esc(s.name)}</h3><div class="meta">${esc(s.sense)} · ${esc(s.level)} · ${esc(s.cost)}</div>
        <p>${esc(s.text)}</p>
        ${used(s.id).length ? `<div class="where">בפתח: <span class="chips">${used(s.id).map(o => `<i style="background:${stColor(o.status)}">${o.id}</i>`).join("")}</span></div>` : ""}</div>
      </button>`).join("")}
    </div></section>`;
},

budget() {
  const b = S.budget;
  const q = b.quotes.reduce((a, x) => a + Number(x.amount || 0), 0);
  const max = Math.max(b.estimateTotal, q, 1);
  return `<section class="view">
    <div class="head"><div><div class="kicker">תקציב והצעות מחיר</div>
      <h1><mark>הצעה לפתח אחד ≈ האומדן לכל החמישה</mark></h1>
      <p>האומדן המקורי: <b>${money(b.estimateTotal)}</b> לחמשת הפתחים. ההצעה של אל-בר: <b>${money(b.quotes[0]?.amount)}</b> לעמדה אחת של 6 מ'.</p></div>
      <button class="btn edit-only" data-act="addQuote">הוספת הצעת מחיר</button></div>
    <div class="budget">
      <div class="panel tbl-wrap">
        <table><thead><tr><th>#</th><th>רכיב</th><th>פירוט</th><th>ספק</th><th class="n">כמות</th><th class="n">ליחידה</th><th class="n">סה"כ</th></tr></thead>
        <tbody>${b.estimate.map((r, i) => `<tr><td>${i + 1}</td><td><b>${esc(r.item)}</b></td><td>${esc(r.detail)}</td><td>${esc(r.vendor)}</td><td class="n">${r.qty}</td><td class="n">${money(r.unit)}</td><td class="n">${money(r.total)}</td></tr>`).join("")}</tbody>
        <tfoot><tr><td></td><td colspan="5">סה"כ אומדן, ${esc(b.estimateSource)}</td><td class="n">${money(b.estimateTotal)}</td></tr></tfoot></table>
      </div>
      <div class="panel compare">
        <h3>אומדן מול הצעה בפועל</h3>
        <div class="bars">
          <div class="barrow"><div class="lbl"><span>אומדן, חמישה פתחים, 37 מ'</span><b>${money(b.estimateTotal)}</b></div><div class="bb"><span data-w="${b.estimateTotal / max * 100}%" style="width:0;background:var(--sea)"></span></div></div>
          <div class="barrow"><div class="lbl"><span>הצעות שהתקבלו (${b.quotes.length})</span><b>${money(q)}</b></div><div class="bb"><span data-w="${q / max * 100}%" style="width:0;background:var(--corten)"></span></div></div>
        </div>
        <p class="insight">המשמעות: <b>האומדן מ-2025 לא מחזיק.</b> צריך לבחור: עמדת דגל אחת יקרה, או רצף פשוט יותר בכל הפתחים.</p>
        ${b.quotes.map(x => `<div class="quote-card"><b class="amt">${money(x.amount)}</b> ${x.vat ? "כולל מע\"מ" : ""} · ${dateHe(x.date)}<br><b>${esc(x.vendor)}</b> · פתח ${x.opening || "?"}<br>${esc(x.item)}<br><span style="color:var(--red)">לא כולל: ${esc(x.excl)}</span>${x.url ? `<br><a href="${esc(x.url)}" target="_blank" rel="noopener">למסמך ההצעה</a>` : ""}</div>`).join("")}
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
  const imgs = S.materials.filter(m => m.type === "image");
  return `<section class="view">
    <div class="head"><div><div class="kicker">איסוף החומר</div>
      <h1>כל החומר במקום אחד: <b>${S.materials.length} פריטים</b></h1>
      <p>מקנבה, מדרייב ומהמייל. כל פריט נפתח במקור. פריט חדש נשמר מיד לכולם.</p></div>
      <div class="filters">${[["all", "הכול"], ...Object.entries(MTYPES)].filter(([k]) => k === "all" || S.materials.some(m => m.type === k)).map(([k, v]) => `<button data-mf="${k}" class="${f === k ? "on" : ""}">${v}</button>`).join("")}</div></div>
    <div class="mat">
      <div class="panel" style="display:flex;flex-direction:column;gap:12px;min-height:0">
        <div class="mlist">${list.map(m => `<a class="mitem" href="${esc(m.url)}" target="_blank" rel="noopener" ${m.type === "image" || m.type === "video" ? `data-img="${esc(m.url)}" data-cap="${esc(m.title)}" data-type="${m.type}"` : ""}>
          <span class="ty">${MTYPES[m.type] || m.type}</span><span>${esc(m.title)}<br><span class="dt">${dateHe(m.date)}</span></span>
          <span class="del edit-only" data-delm="${m.id}">מחיקה</span></a>`).join("")}</div>
        <form class="addform" id="addMat">
          <input name="title" placeholder="שם הפריט" required class="full">
          <input name="url" placeholder="קישור (קנבה, דרייב, תמונה)" required class="full" dir="ltr">
          <select name="type">${Object.entries(MTYPES).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
          <button class="btn primary">הוספה לאוסף</button>
        </form>
      </div>
      <div class="gallery">${imgs.map(m => `<button data-img="${esc(m.url)}" data-cap="${esc(m.title)}"><img src="${esc(m.url)}" alt="${esc(m.title)}" loading="lazy"><span>${esc(m.title)}</span></button>`).join("")}
        <button data-img="assets/video/im-haya-efshar.mp4" data-type="video" data-cap="סרטון חזון: אם היה אפשר..."><img src="assets/img/video-poster.jpg" alt=""><span>סרטון: אם היה אפשר...</span></button></div>
    </div></section>`;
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
  addContact() { drawer("איש קשר חדש", CFIELDS, { k: "fact" }, o => S.contacts.push({ id: uid("c"), ...o })); }
};
const CFIELDS = [["name", "שם"], ["role", "תפקיד במשימה"], ["org", "גוף"], ["email", "דוא\"ל", "email"], ["phone", "טלפון"], ["note", "הערה", "area"], ["k", "רמת ידע", KSEL]];

/* ---------- אירועים ---------- */
document.addEventListener("click", e => {
  const t = e.target.closest("[data-go],[data-act],[data-sel],[data-status],[data-solgo],[data-mf],[data-delm],[data-img],[data-editc],[data-editev],[data-dir]");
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
  else if (d.editc != null) { const i = +d.editc; drawer("עדכון איש קשר", CFIELDS, S.contacts[i], o => Object.assign(S.contacts[i], o), () => S.contacts.splice(i, 1)); }
  else if (d.editev != null) { const i = +d.editev; drawer("עדכון אירוע", [["date", "תאריך", "date"], ["title", "כותרת"], ["text", "פירוט", "area"], ["status", "מצב", "sel:done=בוצע|planned=מתוכנן"], ["k", "רמת ידע", KSEL]], S.timeline[i], o => Object.assign(S.timeline[i], o), () => S.timeline.splice(i, 1)); }
  else if (d.dir) { step(+d.dir); }
  else if (d.img) { if (t.tagName === "A" && (e.metaKey || e.ctrlKey)) return; e.preventDefault(); lightbox(d.img, d.cap, d.type); }
});
document.addEventListener("submit", e => {
  if (e.target.id !== "addMat") return;
  e.preventDefault();
  const o = Object.fromEntries(new FormData(e.target));
  S.materials.push({ id: uid("m"), date: new Date().toISOString().slice(0, 10), ...o });
  save(); render();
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
