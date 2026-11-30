/* Matches page: the whole season's fixtures or results, grouped by week, filterable by competition and club.
   Links can preselect a club: matches/?club=HAM */
window.pageInit = async site => {
  let L;
  try { L = await leagueData(site); }
  catch (e) { console.error(e); $("#matchList").innerHTML = `<div class="empty">The matches couldn’t be loaded. Please try again later, or open the app.</div>`; return; }
  if (L.season) $("#seasonLine").textContent = `${L.season} fixtures and results for every division and the League’s Cup.`;

  const divs = [...new Set(L.games.map(g => g.div).filter(Boolean))].sort((a, b) => Object.keys(DIVISIONS).indexOf(a) - Object.keys(DIVISIONS).indexOf(b));
  $("#fDiv").insertAdjacentHTML("beforeend", divs.map(d => `<option value="${d}">${esc(DIVISIONS[d].name)}</option>`).join(""));
  $("#fClub").insertAdjacentHTML("beforeend", L.clubs.map(c => `<option value="${esc(c.code)}">${esc(c.name)}</option>`).join(""));
  const q = new URLSearchParams(location.search);
  if (q.get("club")) $("#fClub").value = q.get("club");
  let view = q.get("view") === "results" ? "results" : "fixtures";

  const weekStart = iso => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d.toISOString().slice(0, 10); };
  const draw = () => {
    $$("#fTabs button").forEach(b => b.setAttribute("aria-selected", b.dataset.v === view));
    const today = todayISO(), div = $("#fDiv").value, code = $("#fClub").value;
    let list = L.games.filter(g => view === "fixtures" ? g.date >= today && !g.played : g.date < today || g.played);
    if (div) list = list.filter(g => g.div === div);
    if (code) list = list.filter(g => g.home.code === code || g.away.code === code);
    if (!list.length) { $("#matchList").innerHTML = `<div class="empty">No ${view} to show${code || div ? " for this choice" : ""}.</div>`; return; }
    const weeks = {};
    list.forEach(g => (weeks[weekStart(g.date)] = weeks[weekStart(g.date)] || []).push(g));
    let entries = Object.entries(weeks);
    if (view === "results") entries = entries.reverse();
    $("#matchList").innerHTML = entries.map(([wk, gs]) => `
      <div class="week-head"><h2>Week of ${esc(fmtDate(wk, { month: "long", day: "numeric" }))}</h2><span>${gs.length} ${gs.length === 1 ? "game" : "games"}</span></div>
      ${fixturesByDay(gs, view === "results")}`).join("");
  };
  $("#fTabs").addEventListener("click", e => { const b = e.target.closest("button"); if (b) { view = b.dataset.v; draw(); } });
  ["#fDiv", "#fClub"].forEach(s => $(s).addEventListener("change", draw));
  draw();
};
