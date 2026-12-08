// Admin view ("God mode"). Hidden toggle: press and hold the wordmark for ~1.5s.
// Nothing sensitive lives in this file: passcode hash, notes, keeper picks and rankings are stored
// only in this browser's localStorage and never leave the device.
const ADM = { tab: "overview", team: "M" };
function admGet(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }
function admSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function isAdmin() { return admGet("dtown-god", false) === true; }
async function admHash(s) {
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dtown:" + s));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function godToggle() {
  if (isAdmin()) { if (confirm("Leave God mode?")) { admSet("dtown-god", false); admShowLink(); if (location.hash.startsWith("#/admin")) location.hash = "#/season"; } return; }
  const stored = admGet("dtown-god-hash", null);
  const p = prompt(stored ? "Admin passcode:" : "First time here: choose an admin passcode for this browser:");
  if (!p) return;
  const h = await admHash(p);
  if (!stored) { admSet("dtown-god-hash", h); }
  else if (stored !== h) { alert("Incorrect passcode."); return; }
  admSet("dtown-god", true); admShowLink(); location.hash = "#/admin";
}
function admShowLink() {
  const l = document.getElementById("admin-link");
  if (l) l.style.display = isAdmin() ? "" : "none";
  setActiveNav && setActiveNav((location.hash.replace(/^#\//, "").split("/")[0]) || "season");
}
document.addEventListener("DOMContentLoaded", () => {
  admShowLink();
  const w = document.querySelector(".wordmark");
  if (!w) return;
  let t = null;
  const start = () => { t = setTimeout(godToggle, 1500); };
  const stop = () => clearTimeout(t);
  ["mousedown", "touchstart"].forEach((e) => w.addEventListener(e, start, { passive: true }));
  ["mouseup", "mouseleave", "touchend", "touchcancel", "touchmove"].forEach((e) => w.addEventListener(e, stop));
  w.style.userSelect = "none"; w.style.webkitUserSelect = "none"; w.style.webkitTouchCallout = "none";
});
function admTabs() {
  const t = [["overview", "Overview"], ["keepers", "Keeper planner"], ["eval", "Player evaluation"], ["board", "Draft board"], ["league", "League mgmt"], ["notes", "Notes"]];
  return `<div class="adm-tabs">${t.map(([k, l]) => `<a href="#/admin/${k}" class="${ADM.tab === k ? "on" : ""}">${l}</a>`).join("")}</div>`;
}
function renderAdmin(tab) {
  ADM.tab = tab || "overview";
  const body = { overview: admOverview, keepers: admKeepers, eval: admEval, board: admBoard, league: admLeague, notes: admNotes }[ADM.tab] || admOverview;
  app.innerHTML = `<div class="adm-banner"><i class="ti ti-lock" aria-hidden="true"></i><b>God mode</b><span>Only you see this. Data below stays in this browser.</span><button id="adm-exit">Exit</button></div>
    <h1 class="section-title">Admin</h1>${admTabs()}<div id="adm-body"></div>`;
  document.getElementById("adm-exit").onclick = godToggle;
  body(document.getElementById("adm-body"));
}
function admCard(title, sub, inner, cls) { return `<section class="ro-card adm-card ${cls || ""}"><header><div><div class="ro-team">${title}</div>${sub ? `<div class="ro-owner">${sub}</div>` : ""}</div></header><div class="adm-in">${inner}</div></section>`; }
function admOverview(el) {
  const bsum = Object.values(BUDGET_2027).reduce((a, b) => a + b, 0);
  el.innerHTML = `<div class="adm-grid">
    ${admCard("Keeper planner", "Working", `<p>Tick your 2027 keepers and see fees and your live draft budget.</p><a class="adm-btn" href="#/admin/keepers">Open</a>`)}
    ${admCard("Notes", "Working", `<p>Private scratchpad for strategy, scouting and league business.</p><a class="adm-btn" href="#/admin/notes">Open</a>`)}
    ${admCard("League mgmt", "Working", `<p>Budget ledger check (sums to $${bsum}) and data refresh checklist.</p><a class="adm-btn" href="#/admin/league">Open</a>`)}
    ${admCard("Player evaluation", "Planned", `<p>Surplus value per player: production above replacement, in auction dollars, minus price paid. Methodology to be agreed first.</p>`, "dim")}
    ${admCard("Draft board", "Planned", `<p>Your rankings, tiers and target prices.</p>`, "dim")}
  </div>`;
}
function admKeepers(el) {
  const codes = Object.keys(ROSTER_TEAMS).sort((a, b) => ROSTER_TEAMS[a].team.localeCompare(ROSTER_TEAMS[b].team));
  const store = admGet("dtown-adm-keepers", {});
  const code = ADM.team, keep = store[code] || [];
  const ps = ROSTER_PLAYERS.filter((p) => p.o === code).sort((a, b) => (b.sal || 25) - (a.sal || 25));
  const base = (p) => (p.sal === null ? 25 : p.sal);
  const K = keep.length, cap = BUDGET_2027[code];
  const kept = ps.filter((p) => keep.includes(p.n));
  const cost = kept.reduce((s, p) => s + base(p) + 6 + K, 0);
  el.innerHTML = `<div class="ro-pills">${codes.map((c) => `<button data-t="${c}" class="${code === c ? "on" : ""}">${ROSTER_TEAMS[c].team}</button>`).join("")}</div>
    <div class="adm-stats"><div><b>$${cap}</b><small>2027 budget</small></div><div><b>${K}</b><small>keepers</small></div><div><b>$${cost}</b><small>keeper cost</small></div><div class="gold"><b>$${cap - cost}</b><small>left to draft</small></div></div>
    <p class="helper-note">Fee = 2026 salary + $6 + number of keepers (free-agent pickups use a $25 base). Each added keeper raises everyone's fee by $1.</p>
    <div class="ro-tbl-wrap pl-wrap"><table class="ro-tbl"><thead><tr><th>Keep</th><th class="pl">Player</th><th>2026 salary</th><th>2027 fee</th><th>Pts</th><th>Pts/G</th></tr></thead><tbody>${ps.map((p) => {
      const on = keep.includes(p.n), fee = base(p) + 6 + K + (on ? 0 : 1);
      return `<tr class="${on ? "kept" : ""}"><td><input type="checkbox" data-k="${p.n.replace(/"/g, "&quot;")}" ${on ? "checked" : ""}></td><td class="pl"><div class="ro-name">${p.n}</div><div class="ro-nfl">${p.pos} &middot; ${p.nfl || ""}${p.sal === null ? " &middot; FA pickup" : ""}</div></td><td>${p.sal === null ? '<span class="ro-pill soft">FA</span>' : "<b>$" + p.sal + "</b>"}</td><td><span class="ro-fee ${on ? "on" : ""}">$${fee}</span></td><td>${p.pts ? p.pts.toFixed(1) : "-"}</td><td>${p.g ? (p.pts / p.g).toFixed(1) : "-"}</td></tr>`;
    }).join("")}</tbody></table></div>`;
  el.querySelectorAll(".ro-pills button").forEach((b) => (b.onclick = () => { ADM.team = b.dataset.t; admKeepers(el); }));
  el.querySelectorAll("input[data-k]").forEach((i) => (i.onchange = () => {
    const s = new Set(keep); i.checked ? s.add(i.dataset.k) : s.delete(i.dataset.k);
    store[code] = [...s]; admSet("dtown-adm-keepers", store); admKeepers(el);
  }));
}
function admNotes(el) {
  const notes = admGet("dtown-adm-notes", { general: "", draft: "", league: "" });
  const f = [["general", "General"], ["draft", "Draft strategy"], ["league", "League business"]];
  el.innerHTML = f.map(([k, l]) => admCard(l, "", `<textarea data-n="${k}" class="adm-ta" placeholder="Type here&hellip;">${notes[k] || ""}</textarea>`)).join("") +
    `<div class="adm-row"><button class="adm-btn" id="adm-export">Export backup</button><label class="adm-btn">Import backup<input type="file" id="adm-import" accept=".json" hidden></label><span class="helper-note">Notes live only in this browser. Export a backup so you don't lose them if you clear site data.</span></div>`;
  el.querySelectorAll("textarea").forEach((t) => (t.oninput = () => { notes[t.dataset.n] = t.value; admSet("dtown-adm-notes", notes); }));
  document.getElementById("adm-export").onclick = () => {
    const data = {}; Object.keys(localStorage).filter((k) => k.startsWith("dtown-adm")).forEach((k) => (data[k] = localStorage.getItem(k)));
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })); a.download = "dtown-admin-backup.json"; a.click();
  };
  document.getElementById("adm-import").onchange = (e) => {
    const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); Object.keys(d).filter((k) => k.startsWith("dtown-adm")).forEach((k) => localStorage.setItem(k, d[k])); renderAdmin("notes"); } catch (x) { alert("Not a valid backup file."); } };
    if (e.target.files[0]) r.readAsText(e.target.files[0]);
  };
}
function admLeague(el) {
  const sum = Object.values(BUDGET_2027).reduce((a, b) => a + b, 0);
  const ok = sum === 2400;
  const list = Object.keys(ROSTER_TEAMS).sort((a, b) => BUDGET_2027[b] - BUDGET_2027[a]).map((c) => `<div class="ro-sr"><div class="ro-sn">${ROSTER_TEAMS[c].team}</div><div class="ro-bar"><i style="width:${Math.round(((BUDGET_2027[c] - 150) / 100) * 100)}%"></i></div><div class="ro-sv">$${BUDGET_2027[c]}</div><div class="ro-st2">${BUDGET_2027[c] - 200 >= 0 ? "+" : "-"}$${Math.abs(BUDGET_2027[c] - 200)}</div></div>`).join("");
  const chk = admGet("dtown-adm-checks", {});
  const items = ["Refresh rosters and free agents from Yahoo", "Re-pull NFL stats (nflverse)", "Re-check Mike Washington Jr. ownership", "Confirm trade money with each owner", "Update the season and playoff pages after each week", "Publish and confirm the live site"];
  el.innerHTML = admCard("2027 budget ledger", ok ? "Sums to $2,400" : "Does not sum to $2,400 (currently $" + sum + ")", list, ok ? "" : "bad") +
    admCard("Refresh checklist", "Tick as you go", items.map((t, i) => `<label class="adm-chk"><input type="checkbox" data-c="${i}" ${chk[i] ? "checked" : ""}> ${t}</label>`).join(""));
  el.querySelectorAll("input[data-c]").forEach((i) => (i.onchange = () => { chk[i.dataset.c] = i.checked; admSet("dtown-adm-checks", chk); }));
}
function admEval(el) { el.innerHTML = admCard("Player evaluation", "Methodology first", `<p>Planned: surplus value per player = production above replacement (in auction dollars) minus price paid, by owner and by season. We'll agree the methodology before building it.</p>`, "dim"); }
function admBoard(el) { el.innerHTML = admCard("Draft board", "Planned", `<p>Your own rankings, tiers and target prices. Stored privately in this browser.</p>`, "dim"); }
