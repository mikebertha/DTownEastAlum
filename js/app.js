// DTown East Alum - client-side app shell
// Static, data-snapshot PWA. No backend yet: the trade form is UI-only
// (see helper note on that page) until the real sync pipeline exists.

const app = document.getElementById("app");
const navLinks = document.querySelectorAll(".nav-links a");

function avatarPath(slug) {
  return "assets/avatars/" + slug + ".jpg";
}

function ownerBySlug(slug) {
  return OWNERS.find((o) => o.slug === slug);
}

// Keeper helpers. KEEPERS_2026[slug] is a list of { player, salary }, where
// salary is the final keeper fee already applied - not the original draft
// price. "Live" budget is what Draft & budget in the Constitution defines
// as the number that actually matters at the table: trade-adjusted cap
// (BUDGETS_2026) minus total keeper cost.
function keepersFor(slug) {
  return KEEPERS_2026[slug] || [];
}

function keeperCost(slug) {
  return keepersFor(slug).reduce((sum, k) => sum + k.salary, 0);
}

function liveBudget(slug) {
  return BUDGETS_2026[slug] - keeperCost(slug);
}

function daysUntil(dateStr) {
  const target = new Date(dateStr + "T00:00:00");
  const now = new Date();
  const diff = Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  return diff;
}

function setActiveNav(route) {
  navLinks.forEach((a) => {
    a.classList.toggle("active", a.getAttribute("href") === "#/" + route);
  });
}

function trophyIcons(count) {
  return '<i class="ti ti-trophy" aria-hidden="true"></i>'.repeat(count);
}

// Builds the "X received A, B from Y for C, D" sentence purely from
// each move's `to` field - the same field the source trade log already
// states unambiguously ("player -> destination team"). This exists
// specifically so trade direction is never hand-typed as prose again:
// a prior version stored a manually-written summary string per trade and
// one of them had the direction backwards (Mason/Jennings, reported
// 2026-07-24). Grouping by destination and mapping straight into the
// sentence removes that failure mode - there's no second, separately
// authored copy of "who sent what" for a transcription to drift from.
function tradeSummary(trade) {
  const byDest = {};
  const destOrder = [];
  trade.moves.forEach((m) => {
    if (!byDest[m.to]) {
      byDest[m.to] = [];
      destOrder.push(m.to);
    }
    byDest[m.to].push(m.player);
  });
  if (destOrder.length !== 2) {
    // Fallback for anything that isn't a clean two-team trade.
    return destOrder.map((d) => `${d} received ${byDest[d].join(", ")}`).join("; ");
  }
  const [teamA, teamB] = destOrder;
  return `${teamA} received ${byDest[teamA].join(", ")} from ${teamB} for ${byDest[teamB].join(", ")}`;
}

function championBannerHTML() {
  const champ = ownerBySlug(DEFENDING_CHAMPION);
  return `
    <div class="champion-banner">
      <img class="avatar-sm" src="${avatarPath(champ.slug)}" alt="${champ.name}" />
      <div>
        <div class="label">2025 champion</div>
        <div class="name owner-link" data-nav="owners/${champ.slug}">${champ.name} <i class="ti ti-trophy" aria-hidden="true" style="color:var(--gold-dark);font-size:15px;"></i></div>
      </div>
    </div>
  `;
}

// ---------- Season (default landing) ----------
function renderSeason() {
  if (SEASON_STATUS.phase === "regular-season") return renderLiveSeason();
  const draftDays = daysUntil(SEASON_STATUS.draftDate);
  const keeperDays = daysUntil(SEASON_STATUS.keeperDeadline);
  const sortedBudgets = Object.keys(BUDGETS_2026).sort(
    (a, b) => liveBudget(b) - liveBudget(a)
  );

  app.innerHTML = `
    ${championBannerHTML()}
    <h1 class="section-title">Getting ready for the draft</h1>
    <div class="grid-2">
      <div class="stat-tile">
        <div class="label">Draft opens in</div>
        <div class="value">${Math.max(draftDays, 0)} days</div>
        <div class="sub">Mon, Sep 7 &middot; live auction</div>
      </div>
      <div class="stat-tile">
        <div class="label">Keeper deadline</div>
        <div class="value">${Math.max(keeperDays, 0)} days</div>
        <div class="sub">Sun, Sep 6</div>
      </div>
    </div>

    <h2 class="section-title">2026 live draft budgets</h2>
    <p class="helper-note" style="margin-bottom:8px;">After keepers - what's actually left to spend at the table on Sep 7.</p>
    <div class="card">
      ${sortedBudgets
        .map((slug) => {
          const o = ownerBySlug(slug);
          return `<div class="budget-row">
            <span class="owner-link" data-nav="owners/${slug}">${o.name}</span>
            <span class="amount">$${liveBudget(slug)}</span>
          </div>`;
        })
        .join("")}
    </div>

    <h2 class="section-title">Recent activity</h2>
    <div class="card">
      ${RECENT_TRADES.map(
        (t) =>
          `<div style="font-size:12px;color:var(--navy-mid);padding:6px 0;border-bottom:0.5px solid var(--navy-light);">${t.date} &middot; ${tradeSummary(t)}</div>`
      ).join("")}
    </div>

    <div class="quick-tiles">
      <div class="quick-tile" data-nav="playoffs"><i class="ti ti-trophy" aria-hidden="true"></i>Playoffs</div>
      <div class="quick-tile" data-nav="schedule"><i class="ti ti-calendar" aria-hidden="true"></i>Schedule</div>
      <div class="quick-tile" data-nav="trades"><i class="ti ti-arrows-exchange" aria-hidden="true"></i>Trades</div>
      <div class="quick-tile" data-nav="owners"><i class="ti ti-users" aria-hidden="true"></i>Owners</div>
      <div class="quick-tile" data-nav="free-agents"><i class="ti ti-list-search" aria-hidden="true"></i>Free agents</div>
      <div class="quick-tile" data-nav="history"><i class="ti ti-history" aria-hidden="true"></i>History</div>
      <div class="quick-tile" data-nav="constitution"><i class="ti ti-gavel" aria-hidden="true"></i>Constitution</div>
    </div>
  `;
  bindNavClicks();
}

// ---------- Playoffs (shareable seeding page) ----------
function renderPlayoffs() {
  const fmt = (n) => n.toFixed(2);
  const pfRows = ["Eskimo Brothers", "Thug Lifo", "Taylor's TIGHT End", "JBLA", "Allar Akbar"]
    .map((t, i, arr) => {
      const gap = i < arr.length - 1 ? PF_THROUGH_WK13[t] - PF_THROUGH_WK13[arr[i + 1]] : null;
      return `<div class="budget-row"><span>${t}</span><span class="amount">${fmt(PF_THROUGH_WK13[t])}${gap !== null ? ` <span class="helper-note">(+${gap.toFixed(1)} on next)</span>` : ""}</span></div>`;
    })
    .join("");
  const oddsRows = Object.keys(SEED_ODDS_2026)
    .sort((a, b) => SEED_ODDS_2026[b].inPct - SEED_ODDS_2026[a].inPct)
    .map((team) => {
      const d = SEED_ODDS_2026[team];
      const seeds = Object.entries(d.seeds).map(([k, v]) => `#${k} ${v}%`).join(" &middot; ");
      return `<div style="padding:6px 0;border-bottom:0.5px solid var(--navy-light);font-size:12px;">
        <div style="display:flex;justify-content:space-between;"><span style="font-weight:500;">${team}</span><span>${d.inPct}% in</span></div>
        <div class="helper-note">${seeds}</div></div>`;
    }).join("");
  const matchups = WEEK14_2026.map(
    (m) => `<div style="padding:7px 0;border-bottom:0.5px solid var(--navy-light);font-size:13px;display:flex;justify-content:space-between;gap:8px;">
      <span>${m.a} <span class="helper-note">${m.oddsA}%</span></span><span class="helper-note">vs</span>
      <span style="text-align:right;">${m.b} <span class="helper-note">${100 - m.oddsA}%</span></span></div>`
  ).join("");
  const scen = SEED_SCENARIOS_2026.map((r, i) => {
    const flip = r.minGap !== null && r.minGap < 75;
    const order = r.order
      .map((o, k) => `<span style="white-space:nowrap;">${k + 1}. ${o.team} ${o.rec}${o.tied ? "*" : ""}</span>`)
      .join(" &nbsp;");
    return `<div style="padding:8px 0;border-bottom:0.5px solid var(--navy-light);font-size:12px;line-height:1.5;">
      <div class="helper-note">Week 14 winners: ${r.winners.join(", ")}</div>
      <div>${order}</div>
      ${r.minGap === null ? "" : `<div class="helper-note">* seeded by points; closest gap ${r.minGap} pts${flip ? " &mdash; one week of scoring can flip it" : ""}</div>`}
    </div>`;
  }).join("");

  app.innerHTML = `
    <h1 class="section-title">Playoff picture &middot; Week 14</h1>
    <p class="helper-note" style="margin-bottom:8px;">${SEASON_ASOF}. Proposed page for league review. Seeding follows Yahoo's rule; the commissioner can confirm or change it before Week 14 scores come in.</p>

    <h2 class="section-title">How seeds are decided</h2>
    <div class="card" style="font-size:13px;line-height:1.55;">
      <p style="margin:0 0 8px;">Yahoo ranks the standings by <b>record</b>, then <b>total season points</b> (including Week 14). If those were also equal, it would compare the most recent week's score, then the week before, and so on. Yahoo doesn't let this be changed.</p>
      <p style="margin:0 0 8px;">It's how this league has been seeded for years: in 14 of the 17 seasons with tied records at the playoff line, the actual seeds match record-then-points exactly. In 2019 five teams tied at 8-5 and seeds 3&ndash;6 followed points order; JBLA, lowest of the five, finished 7th. In 2022 a three-way tie at 9-5 was also seeded by points. Head-to-head would have changed the seeds in 10 of those seasons.</p>
      <p style="margin:0;"><b>Not a seeding rule:</b> the constitution's "Best regular-season record vs. opponent wins" is Yahoo's Playoff Tie-Breaker setting. It only decides a playoff game that ends in an exact tie.</p>
    </div>

    <h2 class="section-title">Where things stand</h2>
    <div class="card" style="font-size:13px;line-height:1.55;">
      <p style="margin:0 0 6px;"><b>Clinched:</b> Eskimo Brothers (10-3), Thug Lifo, Taylor's TIGHT End, JBLA, Allar Akbar (9-4).</p>
      <p style="margin:0 0 6px;"><b>Last spot:</b> Playoff Dark Horse (8-5) over Broboken No Jokin (7-6). Dark Horse is in with a win or a Broboken loss. If both finish 8-6, Broboken wins on points (about 190 ahead).</p>
      <p style="margin:0;"><b>Out:</b> Nowhere to go but up, Return of the Mac, A Team Has No Name, Black Swans, GoLong Hellen Keller.</p>
    </div>

    <h2 class="section-title">The points race among the five clinched teams</h2>
    <p class="helper-note" style="margin-bottom:8px;">Season points through Week 13. These are the gaps that decide ties, and one week of scoring can move them. Eskimo Brothers is 10-3, but if Taylor\'s TIGHT End beats them they finish 10-4, level with any other 10-4 team, and their points total decides where they land. If every other favorite also wins, all five teams finish 10-4 and seeding is entirely by points.</p>
    <div class="card">${pfRows}</div>

    <h2 class="section-title">Week 14 games</h2>
    <p class="helper-note" style="margin-bottom:8px;">Win odds from each team's season scoring average and spread.</p>
    <div class="card" style="padding:4px 14px;">${matchups}</div>

    <h2 class="section-title">Seed and berth odds</h2>
    <p class="helper-note" style="margin-bottom:8px;">300,000 simulated Week 14s, seeded by record then total points.</p>
    <div class="card" style="padding:4px 14px;">${oddsRows}</div>

    <h2 class="section-title">Every outcome of the four seeding games</h2>
    <p class="helper-note" style="margin-bottom:8px;">Seeds for the five clinched teams. Records are final records; * means seeded by points after a tie. Dark Horse and Broboken sit behind the five on points in any tie.</p>
    <div class="card" style="padding:2px 14px;">${scen}</div>
  `;
  bindNavClicks();
}

// ---------- Season (in-season view) ----------
function ownerOfTeam(team) {
  const row = STANDINGS_2026.find((r) => r.team === team);
  return row ? ownerBySlug(row.slug) : null;
}

function renderLiveSeason() {
  const gridCols = "22px 1fr 44px 58px 58px 32px";
  const statusBadge = (s) =>
    s === "in"
      ? '<span style="color:var(--green-dark);font-weight:500;">Clinched</span>'
      : s === "alive"
      ? '<span style="color:var(--gold-dark);font-weight:500;">Alive</span>'
      : '<span style="color:var(--navy-mid);">Out</span>';
  const fmt = (n) => n.toFixed(2);
  const standingsRows = STANDINGS_2026.map((r, i) => {
    const o = ownerBySlug(r.slug);
    const cut = i === 5 ? "border-bottom:2px solid var(--gold-dark);" : "";
    return `<div class="table-row" style="grid-template-columns:${gridCols};${cut}">
      <span>${r.rank}</span>
      <span><span class="owner-link" data-nav="owners/${r.slug}">${r.team}</span><br/><span class="helper-note">${o.name} &middot; ${statusBadge(r.status)}</span></span>
      <span>${r.w}-${r.l}</span>
      <span>${Math.round(r.pf)}</span>
      <span>${Math.round(r.pa)}</span>
      <span>${r.streak}</span>
    </div>`;
  }).join("");

  const matchupRows = WEEK14_2026.map(
    (m) => `<div style="padding:8px 0;border-bottom:0.5px solid var(--navy-light);font-size:13px;display:flex;justify-content:space-between;gap:8px;">
      <span>${m.a} <span class="helper-note">${m.oddsA}%</span></span>
      <span class="helper-note">vs</span>
      <span style="text-align:right;">${m.b} <span class="helper-note">${100 - m.oddsA}%</span></span>
    </div>`
  ).join("");

  const oddsRows = Object.keys(SEED_ODDS_2026)
    .sort((a, b) => SEED_ODDS_2026[b].inPct - SEED_ODDS_2026[a].inPct)
    .map((team) => {
      const d = SEED_ODDS_2026[team];
      const seeds = Object.entries(d.seeds)
        .filter(([k]) => Number(k) <= 6)
        .map(([k, v]) => `${k}: ${v}%`)
        .join(" &middot; ");
      return `<div style="padding:6px 0;border-bottom:0.5px solid var(--navy-light);font-size:12px;">
        <div style="display:flex;justify-content:space-between;"><span style="font-weight:500;">${team}</span><span>${d.inPct}% in</span></div>
        <div class="helper-note">Seed &mdash; ${seeds}</div>
      </div>`;
    })
    .join("");

  const h = HIGHLIGHTS_2026;
  const weeksHTML = RESULTS_2026.slice()
    .reverse()
    .map(
      (wk) => `<details style="margin-bottom:6px;"><summary style="cursor:pointer;font-size:13px;font-weight:500;padding:6px 0;">Week ${wk.week}</summary>
      <div class="card" style="padding:8px 12px;">
        ${wk.games
          .map(
            (g) => `<div style="display:flex;justify-content:space-between;gap:8px;padding:4px 0;font-size:12px;">
          <span style="${g.sa > g.sb ? "font-weight:500;" : ""}">${g.a} ${fmt(g.sa)}</span>
          <span style="text-align:right;${g.sb > g.sa ? "font-weight:500;" : ""}">${fmt(g.sb)} ${g.b}</span>
        </div>`
          )
          .join("")}
      </div></details>`
    )
    .join("");

  app.innerHTML = `
    ${championBannerHTML()}
    <h1 class="section-title">Week 14 &middot; final week of the regular season</h1>
    <p class="helper-note" style="margin-bottom:8px;">${SEASON_ASOF}. Pulled from Yahoo; every team's record and points reconcile with the league standings.</p>
    <div class="grid-2">
      <div class="stat-tile">
        <div class="label">Playoff berths clinched</div>
        <div class="value">5 of 6</div>
        <div class="sub">Playoff Dark Horse vs Broboken No Jokin for the last spot</div>
      </div>
      <div class="stat-tile">
        <div class="label">Playoffs begin</div>
        <div class="value">Week 15</div>
        <div class="sub">Top 6 &middot; weeks 15, 16, 17</div>
      </div>
    </div>

    <h2 class="section-title">Standings</h2>
    <div class="card" style="padding:6px 0;">
      <div class="table-header" style="grid-template-columns:${gridCols};"><span>#</span><span>Team</span><span>W-L</span><span>PF</span><span>PA</span><span>Str</span></div>
      ${standingsRows}
    </div>
    <p class="helper-note" style="margin-top:6px;">Gold line = playoff cut. Eliminated: Nowhere to go but up, Return of the Mac, A Team Has No Name, Black Swans, GoLong Hellen Keller.</p>

    <h2 class="section-title">Week 14 matchups</h2>
    <p class="helper-note" style="margin-bottom:8px;">Win odds come from a simple model on each team's season scoring average and spread, not Yahoo's projections.</p>
    <div class="card" style="padding:4px 14px;">${matchupRows}</div>

    <h2 class="section-title">Playoff picture</h2>
    <div class="card">
      <div style="font-size:13px;line-height:1.5;">
        <p style="margin:0 0 8px;"><b>Clinched:</b> Eskimo Brothers, Thug Lifo, Taylor's TIGHT End, JBLA and Allar Akbar are in regardless of Week 14. Their seeds (1&ndash;5, and possibly 6) are still open.</p>
        <p style="margin:0 0 8px;"><b>Last spot:</b> Playoff Dark Horse (8-5) is in with a win over Black Swans, or a Broboken No Jokin loss to Return of the Mac. Broboken (7-6) needs to win and have Dark Horse lose; if both finish 8-6, Broboken wins the tiebreaker on total points (about 190 ahead before Week 14).</p>
        <p style="margin:0;"><b>Seeding tiebreaker:</b> Yahoo seeds teams by record, then by total season points (including Week 14). Yahoo's Playoff Tie-Breaker setting, which the constitution repeats, only decides a playoff game that ends in an exact tie. Whether the league wants something different for seeding (such as head-to-head) is an open question for the commissioner.</p>
      </div>
    </div>

    <h2 class="section-title">Seed and berth odds</h2>
    <p class="helper-note" style="margin-bottom:8px;">Simulated 300,000 times: each team's Week 14 score is drawn from its season average and spread, then seeded by record and total points.</p>
    <div class="card" style="padding:4px 14px;">${oddsRows}</div>

    

    <h2 class="section-title">Season highlights</h2>
    <div class="card" style="font-size:13px;line-height:1.6;">
      <div><b>High score:</b> ${h.high.team}, ${fmt(h.high.pts)} (Week ${h.high.week})</div>
      <div><b>Low score:</b> ${h.low.team}, ${fmt(h.low.pts)} (Week ${h.low.week})</div>
      <div><b>Closest game:</b> Week ${h.closest.week}, ${h.closest.a} ${fmt(h.closest.sa)} vs ${h.closest.b} ${fmt(h.closest.sb)}</div>
      <div><b>Biggest blowout:</b> Week ${h.blowout.week}, ${h.blowout.b} ${fmt(h.blowout.sb)} over ${h.blowout.a} ${fmt(h.blowout.sa)}</div>
    </div>

    <h2 class="section-title">Results by week</h2>
    ${weeksHTML}

    <h2 class="section-title">Recent activity</h2>
    <div class="card">
      ${RECENT_TRADES.map(
        (t) =>
          `<div style="font-size:12px;color:var(--navy-mid);padding:6px 0;border-bottom:0.5px solid var(--navy-light);">${t.date} &middot; ${tradeSummary(t)}</div>`
      ).join("")}
    </div>

    <div class="quick-tiles">
      <div class="quick-tile" data-nav="schedule"><i class="ti ti-calendar" aria-hidden="true"></i>Schedule</div>
      <div class="quick-tile" data-nav="trades"><i class="ti ti-arrows-exchange" aria-hidden="true"></i>Trades</div>
      <div class="quick-tile" data-nav="owners"><i class="ti ti-users" aria-hidden="true"></i>Owners</div>
      <div class="quick-tile" data-nav="free-agents"><i class="ti ti-list-search" aria-hidden="true"></i>Free agents</div>
      <div class="quick-tile" data-nav="history"><i class="ti ti-history" aria-hidden="true"></i>History</div>
      <div class="quick-tile" data-nav="constitution"><i class="ti ti-gavel" aria-hidden="true"></i>Constitution</div>
    </div>
  `;
  bindNavClicks();
}

// ---------- History ----------
function renderHistory() {
  const sorted = [...OWNERS].sort((a, b) => b.winPct - a.winPct);

  app.innerHTML = `
    ${championBannerHTML()}
    <h1 class="section-title">All-time standings</h1>
    <div class="table-header">
      <span></span><span></span><span>Owner</span><span>Record</span><span>Win%</span><span>Titles</span>
    </div>
    <div id="standings-rows"></div>
  `;

  const rows = document.getElementById("standings-rows");
  sorted.forEach((o, i) => {
    const row = document.createElement("div");
    row.className = "table-row";
    row.innerHTML = `
      <span style="color:var(--navy-mid);">${i + 1}</span>
      <img class="avatar-xs" src="${avatarPath(o.slug)}" alt="${o.name}" />
      <span class="owner-link" data-nav="owners/${o.slug}">${o.name}</span>
      <span>${o.record}</span>
      <span>${o.winPct.toFixed(1)}%</span>
      <span class="trophy-row">${trophyIcons(o.titles)}</span>
    `;
    rows.appendChild(row);
  });
  bindNavClicks();
}

// ---------- Owners list ----------
function renderOwnersList() {
  const sorted = [...OWNERS].sort((a, b) => b.winPct - a.winPct);
  app.innerHTML = `
    <h1 class="section-title">Owners</h1>
    <div class="owner-grid">
      ${sorted
        .map(
          (o) => `
        <div class="owner-card" data-nav="owners/${o.slug}">
          <div class="head">
            <img class="avatar-sm" src="${avatarPath(o.slug)}" alt="${o.name}" />
            <div class="name">${o.name}</div>
          </div>
          <div class="body">
            ${o.record} &middot; ${o.winPct.toFixed(1)}%<br/>
            <span class="trophy-row">${trophyIcons(o.titles)}</span>
          </div>
        </div>`
        )
        .join("")}
    </div>
  `;
  bindNavClicks();
}

// ---------- Owner profile ----------
function renderOwnerProfile(slug) {
  const o = ownerBySlug(slug);
  if (!o) {
    app.innerHTML = `<p>Owner not found. <a href="#/owners">Back to owners</a></p>`;
    return;
  }
  const budget = BUDGETS_2026[slug];
  const keepers = keepersFor(slug);
  const spent = keeperCost(slug);
  const live = budget - spent;
  app.innerHTML = `
    <div class="card" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap;">
      <img class="avatar-lg" src="${avatarPath(o.slug)}" alt="${o.name}" />
      <div>
        <h1 class="section-title" style="margin:0;">${o.name}</h1>
        <div style="font-size:13px;color:var(--navy-mid);">${o.seasons} seasons &middot; ${o.team2025} (2025)</div>
        <div class="trophy-row" style="margin-top:6px;">${trophyIcons(o.titles)}</div>
      </div>
    </div>

    <div class="grid-2" style="margin-top:16px;">
      <div class="stat-tile">
        <div class="label">All-time record</div>
        <div class="value" style="font-size:18px;">${o.record}</div>
        <div class="sub">${o.winPct.toFixed(1)}% win rate</div>
      </div>
      <div class="stat-tile">
        <div class="label">2026 draft budget</div>
        <div class="value" style="font-size:18px;color:var(--green-dark);">$${budget}</div>
        <div class="sub">before keeper costs</div>
      </div>
      <div class="stat-tile">
        <div class="label">Live draft budget</div>
        <div class="value" style="font-size:18px;color:var(--green-dark);">$${live}</div>
        <div class="sub">${keepers.length ? `after $${spent} on ${keepers.length} keeper${keepers.length === 1 ? "" : "s"}` : "no keepers this year"}</div>
      </div>
      <div class="stat-tile">
        <div class="label">Playoff appearances</div>
        <div class="value" style="font-size:18px;">${o.playoffs} / ${o.seasons}</div>
      </div>
      <div class="stat-tile">
        <div class="label">Finals record</div>
        <div class="value" style="font-size:18px;">${o.titles}-${o.runnerUp}</div>
        <div class="sub">${o.finals} finals appearances, ${o.third} third-place finishes</div>
      </div>
      <div class="stat-tile">
        <div class="label">Points for / against</div>
        <div class="value" style="font-size:18px;">${o.pf.toLocaleString()}</div>
        <div class="sub">${o.pa.toLocaleString()} against</div>
      </div>
      <div class="stat-tile">
        <div class="label">Highest single week</div>
        <div class="value" style="font-size:18px;">${o.highScore.toFixed(2)}</div>
      </div>
    </div>

    <h2 class="section-title">2026 keepers</h2>
    <div class="card">
      ${
        keepers.length
          ? keepers
              .map(
                (k) => `<div class="budget-row"><span>${k.player}</span><span class="amount">$${k.salary}</span></div>`
              )
              .join("")
          : `<p class="helper-note" style="margin:0;">No keepers designated for 2026.</p>`
      }
    </div>

    <p class="helper-note" style="margin-top:16px;">Draft results, trade log, and head-to-head vs. rivals tabs are scoped in the content spec and will land once the data model is wired to a real backend.</p>
    <p><a href="#/owners" class="owner-link">&larr; Back to owners</a></p>
  `;
}

// ---------- Constitution ----------
function settingsGroupHTML(rows) {
  return rows
    .map(
      (r) =>
        `<div class="budget-row"><span style="color:var(--navy-mid);">${r.label}</span><span style="font-weight:500;text-align:right;">${r.value}</span></div>`
    )
    .join("");
}

// Collapsed by default - historical/background context lives here, not
// inline with the active rule. Only rendered if an article has notes.
function notesHTML(notes) {
  if (!notes || !notes.length) return "";
  return `
    <details class="notes-toggle">
      <summary>Why &amp; history</summary>
      <div class="notes-list">
        ${notes.map((n) => `<p>${n}</p>`).join("")}
      </div>
    </details>
  `;
}

// Payout breakdown - a dense single-line string was hard to scan, so this
// gets its own section (heading + card, same pattern as "2026 draft
// budgets") rather than being squeezed inside the Buy-in article's card.
// Each payout is its own row (label left, dollar amount right) with a
// running total in the heading.
function payoutsHTML(payouts) {
  const total = payouts.reduce((sum, p) => sum + p.amount, 0);
  return `
    <h2 class="section-title">Payouts <span class="payouts-total">&middot; $${total.toLocaleString()} total</span></h2>
    <div class="card">
      ${payouts
        .map(
          (p) => `
        <div class="budget-row">
          <span style="color:var(--navy-mid);">${p.label}${
            p.note ? ` <span style="font-size:11px;">(${p.note})</span>` : ""
          }</span>
          <span class="amount">$${p.amount.toLocaleString()}</span>
        </div>
      `
        )
        .join("")}
    </div>
  `;
}

function statusBadge(status) {
  const map = {
    passed: { label: "Passed", cls: "badge-passed" },
    rejected: { label: "Rejected", cls: "badge-rejected" },
    tied_rejected: { label: "Tied / rejected", cls: "badge-rejected" },
    pending: { label: "Pending vote", cls: "badge-pending" },
    rescinded: { label: "Rescinded", cls: "badge-rejected" },
  };
  const m = map[status] || { label: status, cls: "" };
  return `<span class="status-badge ${m.cls}">${m.label}</span>`;
}

function renderConstitution() {
  const articlesHTML = CONSTITUTION_ARTICLES.map(
    (a) => `
      <h2 class="section-title">${a.title}</h2>
      <div class="card">
        ${settingsGroupHTML(a.rows)}
        ${notesHTML(a.notes)}
      </div>
      ${a.payouts ? payoutsHTML(a.payouts) : ""}
    `
  ).join("");

  const docketHTML = DOCKET_2026.map(
    (d) => `
      <div class="card" style="margin-bottom:10px;">
        <div style="font-weight:600;color:var(--navy-dark);margin-bottom:4px;">${d.title}</div>
        <p class="helper-note" style="margin:0;">${d.detail}</p>
      </div>
    `
  ).join("");

  const archiveHTML = PROPOSAL_HISTORY.slice()
    .reverse()
    .map(
      (season) => `
        <details class="archive-season">
          <summary>${season.seasonVoted} vote &middot; for the ${season.effectiveSeason} season</summary>
          <div class="archive-list">
            ${season.proposals
              .map(
                (p) =>
                  `<div class="archive-row">${statusBadge(p.status)}<span>${p.text}</span></div>`
              )
              .join("")}
          </div>
        </details>
      `
    )
    .join("");

  app.innerHTML = `
    <h1 class="section-title">Constitution</h1>
    <p class="helper-note">How the league runs today. Tap "Why &amp; history" under any section for background; tap a season below for the full vote record.</p>

    ${articlesHTML}

    <h2 class="section-title">On the docket for 2026</h2>
    ${
      DOCKET_2026.length
        ? `<p class="helper-note" style="margin-bottom:8px;">Not yet ratified — still in play this cycle.</p>${docketHTML}`
        : `<div class="card"><p class="helper-note" style="margin:0;">Nothing open right now — the full 2025 cycle (8 proposals) was voted on and resolved ahead of the 2026 draft. See the archive below for results. Nothing new has been nominated for the next cycle yet.</p></div>`
    }

    <h2 class="section-title">Full proposal archive</h2>
    <p class="helper-note" style="margin-bottom:8px;">Every proposal on record, 2017-2025, color-coded by outcome.</p>
    ${archiveHTML}
  `;
}

// ---------- Free agents ----------
function renderFreeAgents() {
  app.innerHTML = `
    <h1 class="section-title">Free agents</h1>
    <p class="helper-note">Example data for layout only - live production stats plug in once the nflverse sync is wired up.</p>
    <div class="card" style="padding:0;overflow:hidden;">
      <div class="fa-header">
        <span>Player</span><span>Snap%</span><span>Usage</span><span>Air yds</span><span>Prior $</span>
      </div>
      <div id="fa-rows"></div>
    </div>
  `;
  const rows = document.getElementById("fa-rows");
  FREE_AGENTS.forEach((p) => {
    const row = document.createElement("div");
    row.className = "fa-row";
    row.innerHTML = `
      <span><span style="font-weight:500;">${p.name}</span> <span style="color:var(--navy-mid);font-size:11px;">${p.pos} &middot; ${p.team}</span></span>
      <span>${p.snap > 0 ? p.snap + "%" : "&mdash;"}</span>
      <span>${p.usage}</span>
      <span>${p.airYards > 0 ? p.airYards : "&mdash;"}</span>
      <span>$${p.priorSalary}</span>
    `;
    rows.appendChild(row);
  });
}

// ---------- Schedule ----------
// Circle-method round robin for 12 teams -> 11 unique rounds of 6 games.
// Weeks past 11 wrap around (placeholder until the real post-draft
// schedule is generated).
function roundRobinRounds(teams) {
  const n = teams.length;
  const rounds = [];
  const arr = teams.slice(1);
  for (let r = 0; r < n - 1; r++) {
    const round = [[teams[0], arr[arr.length - 1]]];
    for (let i = 0; i < arr.length / 2 - 0.5; i++) {
      if (i * 2 + 1 < arr.length - 1) {
        round.push([arr[i * 2], arr[i * 2 + 1]]);
      }
    }
    // simpler pairing fallback for even split
    rounds.push(round);
    arr.unshift(arr.pop());
  }
  return rounds;
}

function buildSchedule() {
  const teamNames = OWNERS.map((o) => o.team2025);
  const n = teamNames.length;
  const fixed = teamNames[0];
  const rotating = teamNames.slice(1);
  const rounds = [];
  for (let r = 0; r < n - 1; r++) {
    const pairs = [[fixed, rotating[rotating.length - 1]]];
    for (let i = 0; i < (n - 2) / 2; i++) {
      pairs.push([rotating[i], rotating[n - 3 - i]]);
    }
    rounds.push(pairs);
    rotating.unshift(rotating.pop());
  }
  return rounds; // 11 rounds x 6 games
}

let currentWeek = 1;

function renderSchedule() {
  const rounds = buildSchedule();
  app.innerHTML = `
    <h1 class="section-title">Schedule</h1>
    <div class="week-chips" id="week-chips"></div>
    <div id="matchups"></div>
  `;
  const chipsEl = document.getElementById("week-chips");
  for (let w = 1; w <= 17; w++) {
    const chip = document.createElement("div");
    chip.className = "week-chip" + (w === currentWeek ? " active" : "");
    chip.textContent = "Wk " + w;
    chip.onclick = () => {
      currentWeek = w;
      renderSchedule();
    };
    chipsEl.appendChild(chip);
  }

  const round = rounds[(currentWeek - 1) % rounds.length];
  const box = document.getElementById("matchups");
  if (currentWeek > rounds.length) {
    const note = document.createElement("div");
    note.className = "helper-note";
    note.style.marginBottom = "8px";
    note.textContent = "Rotation repeats past week " + rounds.length + " - placeholder until the real post-draft schedule generates.";
    box.appendChild(note);
  }
  round.forEach((pair, i) => {
    const row = document.createElement("div");
    row.className = "matchup-row";
    row.innerHTML = `
      <span class="team-a">${pair[0]}</span>
      <span class="slot">${TIME_SLOTS[i]}</span>
      <span class="team-b">${pair[1]}</span>
    `;
    box.appendChild(row);
  });
}

// ---------- Trades ----------
function renderTrades() {
  const otherOwners = OWNERS.filter((o) => o.slug !== "mike-bertha");
  app.innerHTML = `
    <h1 class="section-title">Propose a trade</h1>
    <div class="trade-columns">
      <div class="trade-side">
        <div class="helper-note" style="margin-bottom:4px;">Team gives</div>
        <select style="width:100%;margin-bottom:8px;"><option>JBLA (you)</option></select>
        <div class="helper-note" style="margin:8px 0 4px;">Assets sent</div>
        <div id="assets-sent"></div>
        <button class="add-btn"><i class="ti ti-plus" aria-hidden="true"></i> Add player</button>
        <button class="add-btn"><i class="ti ti-currency-dollar" aria-hidden="true" style="color:var(--green);"></i> Add budget (max $30)</button>
      </div>
      <div class="trade-side">
        <div class="helper-note" style="margin-bottom:4px;">Team receives from</div>
        <select id="counterparty" style="width:100%;margin-bottom:8px;">
          <option value="">Select owner&hellip;</option>
          ${otherOwners.map((o) => `<option value="${o.slug}">${o.name}</option>`).join("")}
        </select>
        <div class="helper-note" style="margin:8px 0 4px;">Assets received</div>
        <div id="assets-received">&mdash;</div>
        <button class="add-btn"><i class="ti ti-plus" aria-hidden="true"></i> Add player</button>
        <button class="add-btn"><i class="ti ti-currency-dollar" aria-hidden="true" style="color:var(--green);"></i> Add budget (max $30)</button>
      </div>
    </div>
    <textarea placeholder="Optional note to the league" style="width:100%;min-height:56px;margin:12px 0;padding:8px;border-radius:8px;border:0.5px solid var(--navy-light);"></textarea>
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
      <div class="helper-note"><i class="ti ti-info-circle" aria-hidden="true"></i> Reviewed by commissioner &middot; 1-day reject window</div>
      <button class="submit-btn" id="submit-trade">Submit for review</button>
    </div>
    <p class="helper-note" style="margin-top:16px;">This form isn't wired to storage yet - there's no backend running. It's here so the layout and rules (asset types, $30 budget cap, review workflow) are locked in before that gets built.</p>
  `;
  document.getElementById("submit-trade").onclick = () => {
    alert("Trade submission isn't connected to a backend yet - this button is a placeholder for the real flow.");
  };
}

// ---------- Router ----------
function bindNavClicks() {
  document.querySelectorAll("[data-nav]").forEach((el) => {
    el.onclick = () => {
      window.location.hash = "#/" + el.getAttribute("data-nav");
    };
  });
}

function route() {
  const hash = window.location.hash.replace(/^#\//, "") || "season";
  const parts = hash.split("/");
  setActiveNav(parts[0]);
  if (parts[0] === "season" || parts[0] === "") renderSeason();
  else if (parts[0] === "playoffs") renderPlayoffs();
  else if (parts[0] === "history") renderHistory();
  else if (parts[0] === "owners" && parts[1]) renderOwnerProfile(parts[1]);
  else if (parts[0] === "owners") renderOwnersList();
  else if (parts[0] === "free-agents") renderFreeAgents();
  else if (parts[0] === "schedule") renderSchedule();
  else if (parts[0] === "trades") renderTrades();
  else if (parts[0] === "constitution") renderConstitution();
  else renderSeason();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", route);
window.addEventListener("DOMContentLoaded", () => {
  route();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("service-worker.js").catch(() => {});
  }
});
