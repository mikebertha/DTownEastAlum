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
  const rec = (team) => {
    const r = STANDINGS_2026.find((x) => x.team === team);
    return r ? `${r.w}-${r.l}` : "";
  };
  const pill = (cls, team, extra) =>
    `<span class="pp-pill ${cls}">${team}${extra ? ` <small>${extra}</small>` : ""}</span>`;

  const clinched = STANDINGS_2026.filter((r) => r.status === "in");
  const alive = STANDINGS_2026.filter((r) => r.status === "alive");
  const out = STANDINGS_2026.filter((r) => r.status === "out");
  const oddsFor = (team) => (SEED_ODDS_2026[team] ? SEED_ODDS_2026[team].inPct : 0);

  // Points race
  const race = clinched
    .map((r) => ({ team: r.team, pf: PF_THROUGH_WK13[r.team] }))
    .sort((a, b) => b.pf - a.pf);
  const floor = 1500;
  const top = race[0].pf;
  const raceHTML = race
    .map((r, i) => {
      const w = Math.max(18, ((r.pf - floor) / (top - floor)) * 100);
      const next = race[i + 1];
      const gap = next ? r.pf - next.pf : null;
      return `<div class="pp-bar-row"><div class="nm">${r.team}</div>
        <div class="pp-bar-track"><div class="pp-bar" style="width:${w}%">${r.pf.toFixed(2)}</div></div></div>
        ${gap !== null ? `<div class="pp-gap"><span class="${gap < 10 ? "tight" : ""}">+${gap.toFixed(2)} pts</span></div>` : ""}`;
    })
    .join("");

  // Week 14 games
  const gamesHTML = WEEK14_2026.map((m, i) => {
    const lastSpot = i >= 4;
    const favA = m.oddsA >= 50;
    return `<div class="pp-game">
      <div class="tag">${lastSpot ? pill("alive", "Decides the last spot") : pill("soft", "Seeding game")}</div>
      <div class="teams">
        <div class="${favA ? "fav" : ""}">${m.a}<span class="rec">${rec(m.a)}</span></div>
        <div class="${!favA ? "fav" : ""}" style="text-align:right;">${m.b}<span class="rec">${rec(m.b)}</span></div>
      </div>
      <div class="pp-split"><div class="a" style="width:${m.oddsA}%"></div><div class="b" style="width:${100 - m.oddsA}%"></div></div>
      <div class="pp-split-lbl"><span>${m.oddsA}% win</span><span>${100 - m.oddsA}% win</span></div>
    </div>`;
  }).join("");

  // Seed odds heat grid
  const heatTeams = Object.keys(SEED_ODDS_2026).sort((a, b) => {
    const ia = SEED_ODDS_2026[a].inPct, ib = SEED_ODDS_2026[b].inPct;
    if (ib !== ia) return ib - ia;
    return a < b ? -1 : 1;
  });
  const cell = (pct) => {
    if (!pct || pct < 0.5) return `<div class="c dim">&ndash;</div>`;
    const alpha = Math.min(1, pct / 55) * 0.85 + 0.08;
    const txt = alpha > 0.55 ? "#fff" : "var(--navy-dark)";
    return `<div class="c" style="background:rgba(46,85,144,${alpha.toFixed(2)});color:${txt}">${Math.round(pct)}%</div>`;
  };
  const heatHTML =
    `<div class="pp-heat"><div></div><div class="hd">In</div>${[1, 2, 3, 4, 5, 6].map((n) => `<div class="hd">#${n}</div>`).join("")}` +
    heatTeams
      .map((t) => {
        const d = SEED_ODDS_2026[t];
        return `<div class="tm">${t}</div><div class="c inpct">${Math.round(d.inPct)}%</div>${[1, 2, 3, 4, 5, 6]
          .map((n) => cell(d.seeds[String(n)]))
          .join("")}`;
      })
      .join("") +
    `</div>`;

  // Scenario explorer
  const picks = {};
  const gameDefs = WEEK14_2026.slice(0, 4);
  const pickerHTML = gameDefs
    .map(
      (g, i) => `<div class="pp-pick-row">
        <button class="pp-pick" data-g="${i}" data-w="${g.a}">${g.a}</button>
        <span class="or">or</span>
        <button class="pp-pick" data-g="${i}" data-w="${g.b}">${g.b}</button></div>`
    )
    .join("");
  const outcomeHTML = (r) => {
    const flip = r.minGap !== null && r.minGap < 75;
    return `<div class="pp-outcome">
      <div class="who">${r.winners.map((w) => pill("soft", w, "wins")).join("")}</div>
      <div class="pp-ladder">${r.order
        .map(
          (o, k) => `<div class="pp-rung"><span class="seed">${k + 1}</span><span class="nm">${o.team}</span>
            ${o.tied ? pill("alive", "by points") : "<span></span>"}${pill("navy", o.rec)}</div>`
        )
        .join("")}</div>
      ${flip ? `<p class="pp-note" style="margin-top:10px;">Close call: the tied teams are within ${r.minGap} points, so Week 14 scoring can reorder them.</p>` : ""}
    </div>`;
  };
  function paintResults() {
    const box = document.getElementById("pp-results");
    const clear = document.getElementById("pp-clear");
    if (!box) return;
    document.querySelectorAll(".pp-pick").forEach((b) => {
      b.classList.toggle("on", picks[b.dataset.g] === b.dataset.w);
    });
    const chosen = Object.keys(picks).filter((k) => picks[k]);
    clear.style.display = chosen.length ? "block" : "none";
    if (!chosen.length) {
      box.innerHTML = `<div class="pp-hint">Pick a winner in any of the four games above to see how the seeds fall. Pick all four for one exact answer.</div>`;
      return;
    }
    const match = SEED_SCENARIOS_2026.filter((r) => chosen.every((k) => r.winners[Number(k)] === picks[k]));
    box.innerHTML =
      `<div>${pill("navy", `${match.length} matching outcome${match.length === 1 ? "" : "s"}`)}</div>` + match.map(outcomeHTML).join("");
  }

  app.innerHTML = `
    <div class="pp-hero">
      <div class="pp-eyebrow">Week 14 &middot; final week of the regular season</div>
      <h1>Playoff picture</h1>
      <div class="pp-sub">${SEASON_ASOF}. Seeding follows Yahoo's rule, and the commissioner can confirm or change it before Week 14 scores come in.</div>
      <div class="pp-stats">
        <div class="pp-stat"><div class="n">${clinched.length}</div><div class="l">berths clinched</div></div>
        <div class="pp-stat"><div class="n">1</div><div class="l">spot still open</div></div>
        <div class="pp-stat"><div class="n">Wk 15</div><div class="l">playoffs begin</div></div>
      </div>
    </div>

    <div class="pp-section" style="margin-top:0;">
      <h2>Where things stand</h2>
      <div class="pp-card">
        <div class="pp-group">
          <div class="pp-group-label"><span class="dot in"></span>Clinched</div>
          <div class="pp-pills">${clinched.map((r) => pill("in", r.team, r.w + "-" + r.l)).join("")}</div>
        </div>
        <div class="pp-group">
          <div class="pp-group-label"><span class="dot alive"></span>Fighting for the last spot</div>
          <div class="pp-duel">
            ${alive
              .map(
                (r) => `<div class="side"><div class="t">${r.team}</div><div class="r">${r.w}-${r.l}</div><div class="pct">${Math.round(oddsFor(r.team))}%</div></div>`
              )
              .join('<div class="vs">vs</div>')}
          </div>
          <p class="pp-note">Dark Horse is in with a win over Black Swans, or a Broboken loss to Return of the Mac. If both finish 8-6, Broboken wins the tiebreak on points (about 190 ahead).</p>
        </div>
        <div class="pp-group">
          <div class="pp-group-label"><span class="dot out"></span>Eliminated</div>
          <div class="pp-pills">${out.map((r) => pill("out", r.team, r.w + "-" + r.l)).join("")}</div>
        </div>
      </div>
    </div>

    <div class="pp-section">
      <h2>How seeds are decided</h2>
      <p class="pp-lede">Yahoo's standings rule, which the league can't change in Yahoo.</p>
      <div class="pp-steps">
        <div class="pp-step"><div class="num">1</div><div class="h">Record</div><div class="d">Most wins gets the higher seed.</div></div>
        <div class="pp-step"><div class="num">2</div><div class="h">Total points</div><div class="d">Season points including Week 14.</div></div>
        <div class="pp-step"><div class="num">3</div><div class="h">Latest week</div><div class="d">Then the most recent score, then the week before.</div></div>
      </div>
      <div class="pp-callouts">
        <div class="pp-callout proof">
          <div class="k">The league's history</div>
          <div class="big">14 of 17</div>
          <div>seasons with tied records at the playoff line were seeded by total points. In 2019 five teams tied at 8-5, and the lowest scorer of the five (JBLA) finished 7th. Head-to-head would have changed the seeds in 10 of those seasons.</div>
        </div>
        <div class="pp-callout warn">
          <div class="k">Not a seeding rule</div>
          <div>The constitution's "Best regular-season record vs. opponent wins" is Yahoo's Playoff Tie-Breaker setting. It only decides a playoff <b>game</b> that ends in an exact tie.</div>
        </div>
      </div>
    </div>

    <div class="pp-section">
      <h2>The points race</h2>
      <p class="pp-lede">Season points through Week 13 for the five clinched teams. Bars start at ${floor.toLocaleString()}. If Taylor's TIGHT End beats Eskimo and every other favorite wins, all five finish 10-4 and these points decide the seeding. Red gaps are under 10 points.</p>
      <div class="pp-card">${raceHTML}</div>
    </div>

    <div class="pp-section">
      <h2>Week 14 games</h2>
      <p class="pp-lede">Win odds come from each team's season scoring average and spread.</p>
      <div class="pp-games">${gamesHTML}</div>
    </div>

    <div class="pp-section">
      <h2>Seed odds</h2>
      <p class="pp-lede">Based on 300,000 simulated Week 14s, seeded by record and then total points. Darker means likelier.</p>
      <div class="pp-card">${heatHTML}</div>
    </div>

    <div class="pp-section">
      <h2>What if&hellip;</h2>
      <p class="pp-lede">Tap who wins each Week 14 game. The seeds below update to match.</p>
      <div class="pp-card">
        <div class="pp-picker">${pickerHTML}</div>
        <div class="pp-clear" id="pp-clear" style="display:none;"><button type="button" id="pp-clear-btn">Clear picks</button></div>
        <div class="pp-results" id="pp-results"></div>
        <p class="pp-note">Records are final records. "By points" means the team was seeded after a tie on record. Dark Horse and Broboken sit behind these five on points in any tie.</p>
      </div>
    </div>
  `;
  document.querySelectorAll(".pp-pick").forEach((b) => {
    b.onclick = () => {
      picks[b.dataset.g] = picks[b.dataset.g] === b.dataset.w ? null : b.dataset.w;
      paintResults();
    };
  });
  document.getElementById("pp-clear-btn").onclick = () => {
    Object.keys(picks).forEach((k) => delete picks[k]);
    paintResults();
  };
  paintResults();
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
// ---------- Players (owned + available) ----------
const PL = { q: "", status: "all", pos: "all", owner: "all", inj: false, drafted: false, tab: "fantasy", sort: "pts", dir: -1, limit: 100 };
let PL_ALL = null;
function plBuild() {
  if (PL_ALL) return PL_ALL;
  const owned = ROSTER_PLAYERS.map((p) => ({ ...p, tot: p.tot || {}, status: "owned" }));
  const fa = FA_PLAYERS.map((p) => ({ ...p, tot: p.tot || {}, o: null, sal: null, flag: "", status: "fa" }));
  PL_ALL = owned.concat(fa);
  const by = {};
  PL_ALL.forEach((p) => (by[p.pos] = by[p.pos] || []).push(p));
  Object.values(by).forEach((l) => l.sort((a, b) => b.pts - a.pts).forEach((p, i) => (p.prk = i + 1)));
  PL_ALL.forEach((p) => {
    const a = p.adv || {}, t = p.tot;
    p.ppg = p.g ? p.pts / p.g : null;
    p.touch = a.car_pg !== undefined || a.tgt_pg !== undefined ? (a.car_pg || 0) + (a.tgt_pg || 0) : null;
    p.tds = (t.td || 0) + (t.rutd || 0) + (t.retd || 0);
  });
  return PL_ALL;
}
const PL_COLS = {
  fantasy: [["pts", "Pts", (p) => p.pts, 1], ["ppg", "Pts/G", (p) => p.ppg, 1], ["prk", "Pos rank", (p) => p.prk, 0, "#"], ["g", "GP", (p) => p.g, 0], ["l4", "L4 PPR/G", (p) => p.adv.ppr_l4, 1], ["ros", "% Ros (Yahoo)", (p) => (p.status === "fa" ? p.ros : null), 0, "%"]],
  actual: [["pyd", "Pass yds", (p) => p.tot.yds, 0], ["ryd", "Rush yds", (p) => p.tot.ruy, 0], ["rec", "Rec", (p) => p.tot.rec, 0], ["reyd", "Rec yds", (p) => p.tot.rey, 0], ["tds", "TD", (p) => (p.pos === "K" || p.pos === "DEF" ? null : p.tds), 0], ["fg", "FG made", (p) => p.tot.fgm, 0]],
  advanced: [["snap", "Snap%", (p) => p.adv.snap, 0, "%"], ["touch", "Touches/G", (p) => p.touch, 1], ["tshare", "Tgt share", (p) => p.adv.tgt_share, 0, "%"], ["wopr", "WOPR", (p) => p.adv.wopr, 2], ["ypt", "Y/Tgt", (p) => p.adv.ypt, 1], ["ypc", "Y/C", (p) => p.adv.ypc, 1], ["epa", "EPA/play", (p) => (p.pos === "QB" ? p.adv.epa_db : p.pos === "RB" ? p.adv.rush_epa_c : p.adv.rec_epa_t), 2]],
};
function plFmt(v, d, suf) { return v === null || v === undefined || Number.isNaN(v) ? "-" : (suf === "#" ? "#" : "") + Number(v).toFixed(d) + (suf === "%" ? "%" : ""); }
function plFiltered() {
  const q = PL.q.trim().toLowerCase();
  return plBuild().filter((p) => {
    if (PL.status === "owned" && p.status !== "owned") return false;
    if (PL.status === "fa" && p.status !== "fa") return false;
    if (PL.pos !== "all" && p.pos !== PL.pos) return false;
    if (PL.owner !== "all" && p.o !== PL.owner) return false;
    if (PL.inj && !p.flag) return false;
    if (PL.drafted && p.sal === null) return false;
    if (q && !(p.n.toLowerCase().includes(q) || (p.nfl || "").toLowerCase().includes(q))) return false;
    return true;
  });
}
function plSortVal(p) {
  const k = PL.sort;
  if (k === "n") return p.n.toLowerCase();
  if (k === "pos") return p.pos;
  if (k === "nfl") return p.nfl || "";
  if (k === "own") return p.status === "owned" ? ROSTER_TEAMS[p.o].team.toLowerCase() : "~available";
  if (k === "sal") return p.sal;
  const c = [].concat(PL_COLS.fantasy, PL_COLS.actual, PL_COLS.advanced).find((c) => c[0] === k);
  return c ? c[2](p) : null;
}
function plRows() {
  const cols = PL_COLS[PL.tab];
  const list = plFiltered().map((p) => [p, plSortVal(p)]);
  list.sort((a, b) => {
    const x = a[1], y = b[1];
    const xn = x === null || x === undefined || Number.isNaN(x), yn = y === null || y === undefined || Number.isNaN(y);
    if (xn && yn) return 0;
    if (xn) return 1;
    if (yn) return -1;
    return (x < y ? -1 : x > y ? 1 : 0) * PL.dir;
  });
  return { total: list.length, rows: list.slice(0, PL.limit).map(([p]) => p), cols };
}
function plPaint() {
  const { total, rows, cols } = plRows();
  const th = (k, label, cls) => `<th class="${cls || ""} ${PL.sort === k ? "sorted" : ""}" data-sort="${k}">${label}<i>${PL.sort === k ? (PL.dir > 0 ? "&#9650;" : "&#9660;") : ""}</i></th>`;
  const html = `<div class="ro-tbl-wrap pl-wrap"><table class="ro-tbl pl-tbl"><thead><tr>${th("n", "Player", "pl")}${th("pos", "Pos")}${th("own", "Status", "st")}${th("sal", "Salary")}${cols.map((c) => th(c[0], c[1])).join("")}</tr></thead><tbody>${
    rows.map((p) => {
      const status = p.status === "owned" ? `<span class="pl-own">${ROSTER_TEAMS[p.o].team}</span>` : `<span class="ro-pill avail">Available</span>`;
      const flag = p.flag ? `<span class="ro-pill flag">${p.flag}</span>` : "";
      return `<tr><td class="pl"><div class="ro-name">${p.n}${flag}</div><div class="ro-nfl">${p.nfl || "FA"}</div></td><td><span class="ro-pos ${p.pos}">${p.pos}</span></td><td class="st">${status}</td><td>${p.sal === null ? '<span class="ro-pill soft">&ndash;</span>' : "<b>$" + p.sal + "</b>"}</td>${cols.map((c) => `<td>${plFmt(c[2](p), c[3], c[4])}</td>`).join("")}</tr>`;
    }).join("") || `<tr><td colspan="${cols.length + 4}" style="text-align:center;padding:24px;">No players match these filters.</td></tr>`
  }</tbody></table></div>${total > PL.limit ? `<button class="pl-more" id="pl-more">Show more (${total - PL.limit} more)</button>` : ""}`;
  document.getElementById("pl-count").textContent = `${total} player${total === 1 ? "" : "s"}`;
  document.getElementById("pl-table").innerHTML = html;
  document.querySelectorAll("#pl-table th[data-sort]").forEach((h) => (h.onclick = () => {
    const k = h.dataset.sort;
    if (PL.sort === k) PL.dir = -PL.dir; else { PL.sort = k; PL.dir = ["n", "pos", "nfl", "own", "sal"].includes(k) ? 1 : -1; }
    plPaint();
  }));
  const more = document.getElementById("pl-more");
  if (more) more.onclick = () => { PL.limit += 100; plPaint(); };
  document.querySelectorAll(".pl-ctl [data-f]").forEach((b) => b.classList.toggle("on", PL[b.dataset.f] === (b.dataset.v === "true" ? true : b.dataset.v === "false" ? false : b.dataset.v)));
  document.querySelectorAll(".pl-ctl [data-t]").forEach((b) => b.classList.toggle("on", PL.tab === b.dataset.t));
}
function renderFreeAgents() { PL.status = "fa"; renderPlayers(); }
function renderPlayers() {
  const owners = Object.keys(ROSTER_TEAMS).sort((a, b) => ROSTER_TEAMS[a].team.localeCompare(ROSTER_TEAMS[b].team));
  const pill = (f, v, l) => `<button data-f="${f}" data-v="${v}">${l}</button>`;
  app.innerHTML = `
    <h1 class="section-title">Players</h1>
    <p class="helper-note">${ROSTER_ASOF}. Every rostered player plus the top available free agents by Yahoo points (league scoring). Click a column header to sort. Salary is the current salary; available players have none.</p>
    <div class="pl-ctl">
      <input id="pl-q" type="search" placeholder="Search player or team&hellip;" value="${PL.q.replace(/"/g, "&quot;")}">
      <div class="ro-pills">${pill("status", "all", "All")}${pill("status", "owned", "Owned")}${pill("status", "fa", "Available")}</div>
      <div class="ro-pills">${["all", "QB", "RB", "WR", "TE", "K", "DEF"].map((x) => pill("pos", x, x === "all" ? "All positions" : x)).join("")}</div>
      <div class="pl-row2">
        <select id="pl-owner"><option value="all">All teams</option>${owners.map((c) => `<option value="${c}">${ROSTER_TEAMS[c].team}</option>`).join("")}</select>
        <div class="ro-pills" style="margin:0">${pill("drafted", "true", "Has salary")}${pill("inj", "true", "Injured / IR")}</div>
        <span id="pl-count" class="helper-note"></span>
      </div>
      <div class="ro-seg"><button data-t="fantasy">Fantasy</button><button data-t="actual">Actual stats</button><button data-t="advanced">Advanced</button></div>
    </div>
    <div id="pl-table"></div>`;
  document.getElementById("pl-owner").value = PL.owner;
  document.getElementById("pl-q").oninput = (e) => { PL.q = e.target.value; PL.limit = 100; plPaint(); };
  document.getElementById("pl-owner").onchange = (e) => { PL.owner = e.target.value; if (PL.owner !== "all" && PL.status === "fa") PL.status = "all"; PL.limit = 100; plPaint(); };
  document.querySelectorAll(".pl-ctl [data-f]").forEach((b) => (b.onclick = () => {
    const f = b.dataset.f, v = b.dataset.v;
    if (v === "true") PL[f] = !PL[f]; else PL[f] = v;
    if (f === "status" && v === "fa") PL.owner = "all", (document.getElementById("pl-owner").value = "all");
    PL.limit = 100; plPaint();
  }));
  document.querySelectorAll(".pl-ctl [data-t]").forEach((b) => (b.onclick = () => { PL.tab = b.dataset.t; if (!PL_COLS[PL.tab].some((c) => c[0] === PL.sort) && !["n", "pos", "nfl", "own", "sal"].includes(PL.sort)) { PL.sort = PL_COLS[PL.tab][0][0]; PL.dir = -1; } plPaint(); }));
  plPaint();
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


// ---------- Rosters & trade log ----------
let ROST_TEAM = "M", ROST_TAB = "fantasy";
const RO_COLS = {
  fantasy: { _: [["Pts", (p) => (p.pts ? p.pts.toFixed(1) : "-")], ["Rank", (p) => (p.rk ? "#" + p.rk : "-")], ["GP", (p) => p.adv.gp ?? "-"], ["PPR/G", (p) => rf(p.adv.ppr_pg)], ["Last 4", (p) => rf(p.adv.ppr_l4)], ["Trend", (p) => { const d = (p.adv.ppr_l4 ?? 0) - (p.adv.ppr_pg ?? 0); return p.adv.ppr_l4 === undefined ? "-" : `<span class="ro-tr ${d > 1 ? "up" : d < -1 ? "dn" : ""}">${d > 1 ? "&#9650;" : d < -1 ? "&#9660;" : "&ndash;"}</span>`; }]] },
  actual: {
    QB: [["Cmp/Att", (p) => (p.tot.att ? p.tot.cmp + "/" + p.tot.att : "-")], ["Pass Yds", (p) => p.tot.yds], ["TD", (p) => p.tot.td], ["INT", (p) => p.tot.int], ["Sacks", (p) => p.tot.sk], ["Rush Yds", (p) => p.tot.ruy], ["Rush TD", (p) => p.tot.rutd]],
    RB: [["Car", (p) => p.tot.car], ["Rush Yds", (p) => p.tot.ruy], ["TD", (p) => p.tot.rutd], ["Rec", (p) => p.tot.rec], ["Rec Yds", (p) => p.tot.rey], ["Rec TD", (p) => p.tot.retd], ["Fum", (p) => p.tot.fum]],
    WR: [["Tgt", (p) => p.tot.tgt], ["Rec", (p) => p.tot.rec], ["Rec Yds", (p) => p.tot.rey], ["TD", (p) => p.tot.retd], ["Rush Yds", (p) => p.tot.ruy], ["Fum", (p) => p.tot.fum]],
    K: [["FG", (p) => p.tot.fgm + "/" + p.tot.fga], ["FG%", (p) => (p.tot.fga ? Math.round((100 * p.tot.fgm) / p.tot.fga) + "%" : "-")], ["Long", (p) => p.adv.fg_long ?? "-"], ["50+", (p) => p.adv.fg50 ?? "-"], ["XP", (p) => p.tot.xpm + "/" + p.tot.xpa]],
    DEF: [["Info", () => "Team defense - see fantasy tab"]],
  },
  advanced: {
    QB: [["Snap%", (p) => pc(p.adv.snap)], ["Att/G", (p) => rf(p.adv.att_pg)], ["Y/A", (p) => rf(p.adv.ypa)], ["EPA/dropback", (p) => rf(p.adv.epa_db, 2)], ["CPOE", (p) => rf(p.adv.cpoe)], ["Rush yd/G", (p) => rf(p.adv.rush_yd_pg)]],
    RB: [["Snap%", (p) => pc(p.adv.snap)], ["Car/G", (p) => rf(p.adv.car_pg)], ["Tgt/G", (p) => rf(p.adv.tgt_pg)], ["Y/C", (p) => rf(p.adv.ypc)], ["EPA/C", (p) => rf(p.adv.rush_epa_c, 2)], ["YAC/C", (p) => rf(p.adv.yac_c)]],
    WR: [["Snap%", (p) => pc(p.adv.snap)], ["Tgt/G", (p) => rf(p.adv.tgt_pg)], ["Tgt share", (p) => pc(p.adv.tgt_share)], ["Air-yd share", (p) => pc(p.adv.ay_share)], ["WOPR", (p) => rf(p.adv.wopr, 2)], ["Y/Tgt", (p) => rf(p.adv.ypt)], ["EPA/Tgt", (p) => rf(p.adv.rec_epa_t, 2)]],
    K: [["Info", () => "No usage data for kickers"]],
    DEF: [["Info", () => "No usage data for defenses"]],
  },
};
function rf(v, d = 1) { return v === undefined || v === null ? "-" : Number(v).toFixed(d); }
function pc(v) { return v === undefined || v === null ? "-" : Math.round(v) + "%"; }
function roCols(pos) { const g = pos === "TE" ? "WR" : pos; return ROST_TAB === "fantasy" ? RO_COLS.fantasy._ : RO_COLS[ROST_TAB][g]; }
function roTeam(code) {
  const cap = BUDGET_2027[code], net = cap - 200;
  const ps = ROSTER_PLAYERS.filter((p) => p.o === code);
  return { net, cap, ps };
}
function roPlayerRow(p, cols) {
  const sal = p.sal === null ? `<span class="ro-pill soft">FA</span>` : `<b>$${p.sal}</b>`;
  const flag = p.flag ? `<span class="ro-pill flag">${p.flag}</span>` : "";
  const cells = cols.map(([, fn]) => { let v; try { v = fn(p); } catch (e) { v = "-"; } return `<td>${v === undefined || v === null ? "-" : v}</td>`; }).join("");
  return `<tr><td class="pl"><div class="ro-name">${p.n}${flag}</div><div class="ro-nfl">${p.pos} &middot; ${p.nfl || "FA"}</div></td><td>${sal}</td>${cells}</tr>`;
}
function rosterTeamCard(code) {
  const Tm = ROSTER_TEAMS[code], T = roTeam(code);
  const body = ["QB", "RB", "WR", "TE", "K", "DEF"].map((label) => {
    const list = T.ps.filter((p) => p.pos === label).sort((a, b) => b.pts - a.pts);
    if (!list.length) return "";
    const cols = roCols(label);
    return `<div class="ro-tbl-wrap"><table class="ro-tbl"><thead><tr><th class="pl"><span class="ro-pos ${label}">${label}</span></th><th>Salary</th>${cols.map(([h]) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${list.map((p) => roPlayerRow(p, cols)).join("")}</tbody></table></div>`;
  }).join("");
  const money = T.net === 0 ? "no net trade money" : (T.net > 0 ? "+$" : "-$") + Math.abs(T.net) + " net trade money";
  return `<section class="ro-card" data-team="${code}"><header><div><div class="ro-team">${Tm.team}</div><div class="ro-owner">${Tm.owner}</div></div>
    <div class="ro-chips"><div class="ro-chip"><b>${T.ps.length}</b><small>players</small></div><div class="ro-chip gold"><b>$${T.cap}</b><small>2027 budget</small></div></div></header>
    <div class="ro-sub">2027 budget: $200 base &middot; ${money}</div>${body}</section>`;
}
function renderRosters() {
  const codes = Object.keys(ROSTER_TEAMS).sort((a, b) => ROSTER_TEAMS[a].team.localeCompare(ROSTER_TEAMS[b].team));
  const summ = codes.map((c) => ({ c, T: roTeam(c) })).sort((a, b) => b.T.cap - a.T.cap || ROSTER_TEAMS[a.c].team.localeCompare(ROSTER_TEAMS[b.c].team));
  const sel = ROST_TEAM === "all" ? codes : [ROST_TEAM];
  const tabs = [["fantasy", "Fantasy"], ["actual", "Actual stats"], ["advanced", "Advanced"]];
  const fm = (n) => (n === 0 ? "even" : (n > 0 ? "+$" : "-$") + Math.abs(n));
  app.innerHTML = `
    <h1 class="section-title">Rosters &amp; salaries</h1>
    <div class="ro-tabs"><a class="active" href="#/rosters">Rosters</a><a href="#/rosters/trades">Trade log</a></div>
    <p class="helper-note">${ROSTER_ASOF}. Salary is each player's current salary (2026 draft price or keeper fee), carried through trades; free-agent pickups show FA. 2027 budget = $200 base plus draft money received minus sent in trades, from the draft money in each trade (see the Trade log).</p>
    <div class="ro-block"><div class="ro-bh">2027 draft budget by team <small>base $200 adjusted by trade money</small></div>
      ${summ.map(({ c, T }) => `<div class="ro-sr" data-t="${c}"><div class="ro-sn">${ROSTER_TEAMS[c].team}<small>${T.ps.length} players</small></div><div class="ro-bar"><i style="width:${Math.round(((T.cap - 150) / 100) * 100)}%"></i></div><div class="ro-sv">$${T.cap}</div><div class="ro-st2"><span class="ro-pill ${T.net > 0 ? "up" : T.net < 0 ? "down" : "soft"}">${fm(T.net)}</span></div></div>`).join("")}
    </div>
    <div class="ro-pills">${codes.map((c) => `<button data-t="${c}" class="${ROST_TEAM === c ? "on" : ""}">${ROSTER_TEAMS[c].team}</button>`).join("")}<button data-t="all" class="${ROST_TEAM === "all" ? "on" : ""}">All teams</button></div>
    <div class="ro-seg">${tabs.map(([k, l]) => `<button data-s="${k}" class="${ROST_TAB === k ? "on" : ""}">${l}</button>`).join("")}</div>
    <div id="ro-cards">${sel.map(rosterTeamCard).join("")}</div>`;
  app.querySelectorAll(".ro-pills button").forEach((b) => (b.onclick = () => { ROST_TEAM = b.dataset.t; renderRosters(); }));
  app.querySelectorAll(".ro-seg button").forEach((b) => (b.onclick = () => { ROST_TAB = b.dataset.s; renderRosters(); }));
  app.querySelectorAll(".ro-sr[data-t]").forEach((r) => (r.onclick = () => { ROST_TEAM = r.dataset.t; renderRosters(); document.querySelector(".ro-pills").scrollIntoView(); }));
}
function renderTradeLog() {
  const fmtD = (d) => new Date(d + "T12:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" });
  const tr = TRADES_2026.slice().sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  app.innerHTML = `
    <h1 class="section-title">Rosters &amp; salaries</h1>
    <div class="ro-tabs"><a href="#/rosters">Rosters</a><a class="active" href="#/rosters/trades">Trade log</a></div>
    <p class="helper-note">All ${tr.length} trades of 2026, newest first. Salary is the draft price; free-agent pickups have none. Net = draft salary received minus sent.</p>
    ${tr.map((t) => {
      const dm = (t.draftMoney || []).map((m) => `${ROSTER_TEAMS[m.frm].team} &rarr; ${ROSTER_TEAMS[m.to].team}: <b>$${m.amt}</b> draft money`).join(" &middot; ");
      return `<section class="ro-card"><header><div class="ro-team">${fmtD(t.date)}</div><div class="ro-owner">${t.time || ""}</div></header>
      <div class="ro-trade">${t.sides.map((s) => { const net = s.inSal - s.outSal; return `<div class="ro-side"><div class="ro-sh"><span>${ROSTER_TEAMS[s.t].team}</span><span class="ro-pill ${net > 0 ? "up" : net < 0 ? "down" : "soft"}">${net > 0 ? "+" : ""}$${net} net</span></div>
        <div class="helper-note">Receives</div>${s.gets.map((g) => `<div class="ro-get"><span>${g.n}</span>${g.sal === null ? `<span class="ro-pill soft">FA</span>` : `<b>$${g.sal}</b>`}</div>`).join("")}</div>`; }).join("")}</div>
      ${dm ? `<div class="ro-dm">${dm}</div>` : ""}</section>`;
    }).join("")}`;
}

function route() {
  const hash = window.location.hash.replace(/^#\//, "") || "season";
  const parts = hash.split("/");
  setActiveNav(parts[0]);
  if (parts[0] === "season" || parts[0] === "") renderSeason();
  else if (parts[0] === "playoffs") renderPlayoffs();
  else if (parts[0] === "rosters" && parts[1] === "trades") renderTradeLog();
  else if (parts[0] === "rosters") renderRosters();
  else if (parts[0] === "history") renderHistory();
  else if (parts[0] === "owners" && parts[1]) renderOwnerProfile(parts[1]);
  else if (parts[0] === "owners") renderOwnersList();
  else if (parts[0] === "free-agents") renderFreeAgents();
  else if (parts[0] === "players") { renderPlayers(); }
  else if (parts[0] === "admin") { if (typeof isAdmin === "function" && isAdmin()) renderAdmin(parts[1]); else renderSeason(); }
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
