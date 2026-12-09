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
const EV = { w: "5", pos: "all", q: "", waiver: false, keeper: false, sort: "sur", dir: -1, limit: 60 };
function admEval(el) {
  if (typeof EVAL_ROWS === "undefined") {
    el.innerHTML = admCard("Player evaluation", "Loading model data…", "<p>One moment.</p>");
    const s = document.createElement("script"); s.src = "js/eval2026.js?v=11"; s.onload = () => admEval(el);
    s.onerror = () => (el.innerHTML = admCard("Player evaluation", "Could not load", "<p>Model data missing.</p>")); document.head.appendChild(s); return;
  }
  const rows = EVAL_ROWS.map((r) => { const d = r["d" + EV.w], v = r["v" + EV.w]; return { ...r, val: d, sur: d - r.price, wins: v }; });
  const ranked = rows.slice().sort((a, b) => b.sur - a.sur); ranked.forEach((r, i) => (r.rk = i + 1));
  const rr = (k) => EVAL_ROWS.map((r) => r["d" + k] - r.price);
  const rankOf = (k) => { const arr = EVAL_ROWS.map((r, i) => [rr(k)[i], i]).sort((a, b) => b[0] - a[0]); const m = {}; arr.forEach((x, i) => (m[x[1]] = i + 1)); return m; };
  if (!EV._ranks) EV._ranks = { 0: rankOf(0), 5: rankOf(5), 10: rankOf(10) };
  rows.forEach((r) => { const i = EVAL_ROWS.indexOf(EVAL_ROWS.find((x) => x.n === r.n && x.pos === r.pos)); const a = [EV._ranks[0][i], EV._ranks[5][i], EV._ranks[10][i]]; r.lo = Math.min(...a); r.hi = Math.max(...a); });
  const q = EV.q.trim().toLowerCase();
  const list = ranked.filter((r) => (EV.waiver || r.src === "draft") && (EV.pos === "all" || r.pos === EV.pos) && (!EV.keeper || r.keeper) && (!q || r.n.toLowerCase().includes(q) || (r.nfl || "").toLowerCase().includes(q)));
  const key = { rk: (r) => r.rk, n: (r) => r.n.toLowerCase(), pos: (r) => r.pos, price: (r) => r.price, gp: (r) => r.gp, par: (r) => r.par, wins: (r) => r.wins, big: (r) => r.big, miss: (r) => (r.miss === undefined ? -1 : r.miss), short: (r) => (r.short === undefined ? -1 : r.short), avail: (r) => (r.avail === undefined ? -1 : r.avail), val: (r) => r.val, sur: (r) => r.sur }[EV.sort] || ((r) => r.sur);
  list.sort((a, b) => { const x = key(a), y = key(b); return (x < y ? -1 : x > y ? 1 : 0) * EV.dir; });
  const th = (k, l, c) => `<th class="${c || ""} ${EV.sort === k ? "sorted" : ""}" data-s="${k}">${l}<i>${EV.sort === k ? (EV.dir > 0 ? "&#9650;" : "&#9660;") : ""}</i></th>`;
  const M = EVAL_META, pill = (f, v, l) => `<button data-f="${f}" data-v="${v}" class="${String(EV[f]) === String(v) ? "on" : ""}">${l}</button>`;
  const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(Math.round(n));
  el.innerHTML = `
    <div class="ro-block"><div class="ro-bh">2026 player surplus <small>${M.asof} &middot; provisional</small></div>
      <p class="helper-note">Surplus = value in auction dollars minus price paid (draft price or keeper fee). Value = weekly win-probability added over a replacement-level player, plus a bonus for weeks that could produce the league's top score, summed over the season and converted so total value equals the $${M.spent.toLocaleString()} spent in the draft. Only weeks a player actually played count, and a player can't be worth less than $0 (you'd drop him).</p>
      <details class="ev-d"><summary>Method and settings</summary><div class="helper-note">League scoring recomputed weekly from NFL game logs (matches Yahoo's season totals within about 0.1 point per offensive player). Typical team scores ${M.teamMean} &plusmn; ${M.teamSd}. A week's value = P(win) at ${M.teamMean}+&Delta; minus 50%, where &Delta; = points above that position's replacement rate; the top-score term uses P(highest of 12 teams) = P(win)^11, weighted by the toggle below. Replacement is ex-ante and risk-adjusted: from Yahoo weekly projections vs. actual scores for Weeks 1&ndash;13, I took the marginal starters managers actually used (QB 7&ndash;12, RB/WR 19&ndash;30, TE 7&ndash;12 by projection each week). Their average points per game are the replacement rate (${Object.entries(M.repl).filter(([k]) => !['K','DEF'].includes(k)).map(([k, v]) => k + " " + v).join(", ")}; K ${M.repl.K}, DEF ${M.repl.DEF} set just below the starter cutoff). Bust risk is priced in: each week a player is compared against the full distribution of those replacement outcomes (not just the average), so a replacement who sometimes scores 1&ndash;3 points is worth less than a steady one. Bust rates (under 40% of projection): QB 10%, RB 12%, WR 21%, TE 26%. Availability: Avail = games played / team games; Missed = team games he didn't play (injury, scratch or not yet on a roster); Cut short = games where his offensive snaps fell below half his normal load (likely injured in game or benched mid-game), the costly case since you can't swap him out. Not yet included: Week 14 and the playoffs, future (keeper) value, trade value, and manager-level lineup decisions.</div></details>
    </div>
    <div class="pl-ctl">
      <input id="ev-q" type="search" placeholder="Search player or team&hellip;" value="${EV.q.replace(/"/g, "&quot;")}">
      <div class="ro-pills">${["all", "QB", "RB", "WR", "TE", "K", "DEF"].map((x) => pill("pos", x, x === "all" ? "All positions" : x)).join("")}</div>
      <div class="pl-row2"><div class="ro-seg">${[["0", "No ceiling bonus"], ["5", "Half-win top score"], ["10", "Full-win top score"]].map(([v, l]) => `<button data-f="w" data-v="${v}" class="${EV.w === v ? "on" : ""}">${l}</button>`).join("")}</div>
        <div class="ro-pills" style="margin:0">${pill("keeper", "true", "Keepers only")}${pill("waiver", "true", "Include waiver adds")}</div><span class="helper-note">${list.length} players</span></div>
    </div>
    <div class="ro-tbl-wrap pl-wrap"><table class="ro-tbl pl-tbl"><thead><tr>${th("rk", "#")}${th("n", "Player", "pl")}${th("pos", "Pos")}${th("sur", "Surplus")}${th("val", "Value")}${th("price", "Price")}${th("wins", "Wins added")}${th("par", "Pts vs repl")}${th("big", "Big wks")}${th("gp", "GP")}${th("avail", "Avail")}${th("miss", "Missed")}${th("short", "Cut short")}<th>Ceiling-sensitive?</th></tr></thead><tbody>${
      list.slice(0, EV.limit).map((r) => `<tr><td>${r.rk}</td><td class="pl"><div class="ro-name">${r.n}${r.flag ? `<span class="ro-pill flag">${r.flag}</span>` : ""}${r.keeper ? `<span class="ro-pill soft" style="margin-left:6px">keeper</span>` : ""}${r.src === "waiver" ? `<span class="ro-pill soft" style="margin-left:6px">waiver</span>` : ""}</div><div class="ro-nfl">${r.nfl || ""}${r.owner ? " &middot; " + ROSTER_TEAMS[r.owner].team : " &middot; no longer on a roster"}</div></td><td><span class="ro-pos ${r.pos}">${r.pos}</span></td><td class="${r.sur >= 0 ? "ev-pos" : "ev-neg"}"><b>${r.sur >= 0 ? "+" : ""}${money(r.sur)}</b></td><td>${money(r.val)}</td><td>$${r.price}</td><td>${r.wins.toFixed(2)}</td><td>${r.par > 0 ? "+" : ""}${r.par.toFixed(0)}</td><td>${r.big}</td><td>${r.gp}</td><td>${r.avail === undefined ? "-" : r.avail + "%"}</td><td>${r.miss === undefined ? "-" : r.miss}</td><td>${r.short === undefined ? "-" : (r.short ? `<span class="ro-pill flag">${r.short}</span>` : "0")}</td><td>${r.hi - r.lo >= 10 ? `<span class="ro-pill avail">#${r.lo}&ndash;#${r.hi}</span>` : '<span class="ro-pill soft">stable</span>'}</td></tr>`).join("")
    }</tbody></table></div>${list.length > EV.limit ? `<button class="pl-more" id="ev-more">Show more (${list.length - EV.limit})</button>` : ""}`;
  el.querySelectorAll("[data-f]").forEach((b) => (b.onclick = () => { const f = b.dataset.f, v = b.dataset.v; if (v === "true") EV[f] = !EV[f]; else EV[f] = v; EV.limit = 60; admEval(el); }));
  el.querySelectorAll("th[data-s]").forEach((h) => (h.onclick = () => { const k = h.dataset.s; if (EV.sort === k) EV.dir = -EV.dir; else { EV.sort = k; EV.dir = k === "n" || k === "pos" || k === "rk" ? 1 : -1; } admEval(el); }));
  const qi = document.getElementById("ev-q"); qi.oninput = (e) => { EV.q = e.target.value; EV.limit = 60; const p = e.target.selectionStart; admEval(el); const n = document.getElementById("ev-q"); n.focus(); n.setSelectionRange(p, p); };
  const m = document.getElementById("ev-more"); if (m) m.onclick = () => { EV.limit += 60; admEval(el); };
}
function admBoard(el) { el.innerHTML = admCard("Draft board", "Planned", `<p>Your own rankings, tiers and target prices. Stored privately in this browser.</p>`, "dim"); }
