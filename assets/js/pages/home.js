/* Home page: feature story, next match, fixtures/results, mini table, leaders, clubs, promos. */
const PITCH = `<svg viewBox="0 0 400 260" fill="none" stroke="#fff" stroke-width="3"><rect x="4" y="4" width="392" height="252" rx="4"/>
  <line x1="200" y1="4" x2="200" y2="256"/><circle cx="200" cy="130" r="42"/><rect x="4" y="70" width="58" height="120"/><rect x="338" y="70" width="58" height="120"/>
  <rect x="4" y="102" width="20" height="56"/><rect x="376" y="102" width="20" height="56"/></svg>`;

window.pageInit = async site => {
  $$("#appLink, #appQuick").forEach(a => (a.href = site.appUrl));

  // Feature story = the newest news item; older items go in "Latest news"
  fill("#feature", async () => {
    const { items } = await content("news");
    const n = items[0];
    const rest = items.slice(1, 4);
    if (rest.length) {
      $("#moreNews").hidden = false;
      $("#newsGrid").innerHTML = rest.map(x => `<a class="card news-item" href="news/" style="text-decoration:none;color:inherit">
        <time>${esc(fmtDate(x.date, { month: "short", day: "numeric", year: "numeric" }))}</time>${draftTag(x)}<h3>${esc(x.title)}</h3></a>`).join("");
    }
    const art = n && n.image ? `<img class="photo" src="assets/img/news/${esc(n.image)}" alt="">`
                             : `<div class="art">${PITCH}<img class="crest" src="assets/img/crest.svg" alt=""></div>`;
    if (!n) return `${art}<div class="txt"><p class="eyebrow">${esc(site.season)}</p><h1>${esc(site.name)}</h1></div>`;
    return `${art}<div class="txt">
      <p class="eyebrow">News<time datetime="${esc(n.date)}">${esc(fmtDate(n.date, { month: "long", day: "numeric", year: "numeric" }))}</time>${draftTag(n)}</p>
      <h1>${esc(n.title)}</h1>
      <p>${esc(String(n.body || "").split(/\n\s*\n/)[0])}</p>
      <a class="btn btn-accent" href="news/">Read more</a></div>`;
  });

  let L;
  try { L = await leagueData(site); }
  catch (e) { console.error(e); ["#nextMatch", "#homeMatches", "#miniTable", "#leaders", "#clubRow"].forEach(s => $(s).innerHTML = `<div class="empty">Couldn’t load the league data right now.</div>`); return; }
  const today = todayISO();

  // Next match spotlight
  const nm = L.games.find(g => g.date >= today && !g.played);
  $("#nextMatch").innerHTML = nm ? `<div class="lbl"><span>Next match</span>${divTag(nm.div)}</div>
    <div class="nm-teams"><a href="${clubUrl(nm.home)}">${badge(nm.home, "lg")}<span>${esc(nm.home.name)}</span></a><span class="vs">VS</span>
      <a href="${clubUrl(nm.away)}">${badge(nm.away, "lg")}<span>${esc(nm.away.name)}</span></a></div>
    <div class="nm-when">${esc(fmtDate(nm.date, { weekday: "long", month: "long", day: "numeric" }))} · ${esc(fmtTime(nm.time))}<span>${esc(nm.venue)}</span></div>`
    : `<div class="lbl"><span>Next match</span></div><p class="muted">No games scheduled right now. See you next season!</p>`;

  // Fixtures (next matchday, up to 7 days) / Results (last matchday)
  const upcoming = L.games.filter(g => g.date >= today && !g.played);
  const firstDay = upcoming.length ? upcoming[0].date : null;
  const nextSet = firstDay ? upcoming.filter(g => g.date <= addDays(firstDay, 6)) : [];
  const played = L.games.filter(g => g.played);
  const lastDay = played.length ? played[played.length - 1].date : null;
  const lastSet = lastDay ? played.filter(g => g.date > addDays(lastDay, -7)) : [];
  const drawMatches = m => { $("#homeMatches").innerHTML = fixturesByDay(m === "next" ? nextSet : lastSet, m === "last"); };
  $("#mTabs").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#mTabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    drawMatches(b.dataset.m);
  });
  drawMatches(nextSet.length ? "next" : "last");
  if (!nextSet.length) $$("#mTabs button").forEach(x => x.setAttribute("aria-selected", x.dataset.m === "last"));

  // Mini table
  const tables = L.tables.filter(t => t.rows.length);
  $("#tTabs").innerHTML = tables.map((t, i) => `<button role="tab" aria-selected="${i === 0}" data-i="${i}">${esc(DIVISIONS[t.div] ? DIVISIONS[t.div].short : t.name)}</button>`).join("");
  const drawTable = t => {
    $("#miniTable").innerHTML = `<div class="table-wrap"><table class="lt"><thead><tr><th class="pos">Pos</th><th class="club">Club</th><th>P</th><th>GD</th><th>Pts</th></tr></thead>
      <tbody>${t.rows.map(r => `<tr><td class="pos">${r.pos}</td><td class="club"><a href="${clubUrl(r.club)}">${badge(r.club, "sm")}<span>${esc(r.club.name)}</span></a></td>
        <td>${r.gp}</td><td>${r.diff > 0 ? "+" : ""}${r.diff}</td><td class="pts">${r.pts}</td></tr>`).join("")}</tbody></table></div>`;
  };
  $("#tTabs").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#tTabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    drawTable(tables[+b.dataset.i]);
  });
  if (tables.length) drawTable(tables[0]); else $("#miniTable").innerHTML = `<div class="empty">No table yet.</div>`;

  // Clubs
  $("#clubRow").innerHTML = DIV_ORDER.flatMap(d => L.clubs.filter(c => c.div === d))
    .map(c => `<a class="club-tile" href="${clubUrl(c)}">${badge(c, "lg")}<span>${esc(c.name)}</span></a>`).join("");

  // Leaders (goals / assists) from the rosters
  try {
    const R = await rosterData(site);
    const draw = k => {
      const list = R.players.filter(p => p[k] > 0).sort((a, b) => b[k] - a[k] || a.gp - b.gp).slice(0, 5);
      if (!list.length) { $("#leaders").innerHTML = `<div class="empty">No ${k === "g" ? "goals" : "assists"} yet.</div>`; return; }
      const [top, ...rest] = list;
      $("#leaders").innerHTML = `<div class="lead-top"><span class="rank">1</span>${photo(top)}
        <div class="who"><b>${esc(top.name)}</b><span>${badge(top.club, "sm")}${esc(top.club ? top.club.name : "")}</span></div>
        <div class="val">${top[k]}<small>${k === "g" ? "Goals" : "Assists"}</small></div></div>
        <ol class="lead-list">${rest.map((p, i) => `<li><span class="rk">${i + 2}</span>${badge(p.club, "sm")}
          <span class="nm"><b>${esc(p.name)}</b><span>${esc(p.club ? p.club.name : "")}</span></span><span class="v">${p[k]}</span></li>`).join("")}</ol>`;
    };
    $("#lTabs").addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      $$("#lTabs button").forEach(x => x.setAttribute("aria-selected", x === b));
      draw(b.dataset.s);
    });
    draw("g");
  } catch (e) { console.error(e); $("#leaders").innerHTML = `<div class="empty">Couldn’t load player stats right now.</div>`; }
};
