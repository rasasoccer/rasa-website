/* Stats page: top scorers and assists (from the team rosters) and clean sheets (from results). */
window.pageInit = async site => {
  let L, R;
  try { [L, R] = await Promise.all([leagueData(site), rosterData(site)]); }
  catch (e) { console.error(e); $("#statList").innerHTML = `<div class="empty">Stats couldn’t be loaded. Please try again later.</div>`; return; }
  $("#sDiv").insertAdjacentHTML("beforeend", DIV_ORDER.map(d => `<option value="${d}">${esc(DIVISIONS[d].name)}</option>`).join(""));
  let stat = "g";
  const LABEL = { g: "Goals", a: "Assists", cs: "Clean sheets" };

  // Clean sheets: league games where the club let in no goals
  const cleanSheets = () => L.clubs.map(c => {
    const gs = L.games.filter(g => g.played && g.div !== "lc" && (g.home === c || g.away === c));
    const cs = gs.filter(g => (g.home === c ? g.as : g.hs) === 0).length;
    return { club: c, cs, gp: gs.length };
  }).filter(x => x.cs > 0).sort((a, b) => b.cs - a.cs || a.gp - b.gp);

  const draw = () => {
    $$("#sTabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.s === stat));
    const div = $("#sDiv").value;
    if (stat === "cs") {
      const list = cleanSheets().filter(x => !div || x.club.div === div).slice(0, 20);
      $("#statNote").textContent = "Clean sheets: league games in which the club didn’t let in a goal.";
      if (!list.length) { $("#statLeader").innerHTML = ""; $("#statList").innerHTML = `<div class="empty">No clean sheets yet.</div>`; return; }
      const t = list[0];
      $("#statLeader").innerHTML = `<div class="leader-card">${badge(t.club, "xl")}<span class="lbl">Most clean sheets</span>
        <span class="big">${t.cs}</span><h2>${esc(t.club.name)}</h2><span class="club">${esc(DIVISIONS[t.club.div] ? DIVISIONS[t.club.div].name : "")} · ${t.gp} games</span></div>`;
      $("#statList").innerHTML = `<div class="table-wrap stat-table"><table class="lt"><thead><tr><th class="pos">#</th><th class="club">Club</th><th>P</th><th>CS</th></tr></thead>
        <tbody>${list.map((x, i) => `<tr><td class="pos">${i + 1}</td><td class="club"><a href="${clubUrl(x.club)}">${badge(x.club)}<span>${esc(x.club.name)}</span></a></td>
          <td>${x.gp}</td><td class="pts">${x.cs}</td></tr>`).join("")}</tbody></table></div>`;
      return;
    }
    $("#statNote").textContent = "Goals and assists as recorded on the team rosters. Ties go to the player with fewer games.";
    const list = R.players.filter(p => p[stat] > 0 && (!div || (p.club && p.club.div === div))).sort((a, b) => b[stat] - a[stat] || a.gp - b.gp).slice(0, 20);
    if (!list.length) { $("#statLeader").innerHTML = ""; $("#statList").innerHTML = `<div class="empty">No ${LABEL[stat].toLowerCase()} yet.</div>`; return; }
    const t = list[0];
    $("#statLeader").innerHTML = `<div class="leader-card">${badge(t.club, "lg")}${photo(t)}<span class="lbl">${stat === "g" ? "Top scorer" : "Most assists"}</span>
      <span class="big">${t[stat]}</span><h2>${esc(t.name)}</h2><span class="club">${esc(t.club ? t.club.name : "")} · ${t.gp} games</span></div>`;
    $("#statList").innerHTML = `<div class="table-wrap stat-table"><table class="lt"><thead><tr><th class="pos">#</th><th class="club">Player</th><th>P</th><th>${stat === "g" ? "G" : "A"}</th></tr></thead>
      <tbody>${list.map((p, i) => `<tr><td class="pos">${i + 1}</td><td class="player"><div class="who">${photo(p).replace('class="ph"', 'class="ph sm"')}
        <div><b>${esc(p.name)}</b><span>${badge(p.club, "sm")}${esc(p.club ? p.club.name : "")}</span></div></div></td>
        <td>${p.gp}</td><td class="pts">${p[stat]}</td></tr>`).join("")}</tbody></table></div>`;
  };
  $("#sTabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { stat = b.dataset.s; draw(); } });
  $("#sDiv").addEventListener("change", draw);
  draw();
};
