/* Schedule & Standings page: standings by division, the next 7 days and recent results.
   Data comes from the RASA app (see assets/js/league-data.js). */
let divTab = 0;
window.pageInit = async site => {
  $$("#appLink").forEach(a => (a.href = site.appUrl));
  let data;
  try { data = await leagueData(site); }
  catch (e) {
    console.error(e);
    ["#table", "#upcoming", "#results"].forEach(s => ($(s).innerHTML = `<div class="empty">The schedule couldn’t be loaded. Please try again later, or open the app.</div>`));
    return;
  }
  const { games, standings, updatedAt, season } = data;
  if (season) $("#seasonLine").textContent = `${season}: this week’s games, recent results and the table for every division.`;
  if (updatedAt) $("#updated").textContent = "Updated " + new Date(updatedAt).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

  const today = todayISO();
  $("#upcoming").innerHTML = gamesByDay(games.filter(g => g.date >= today && g.date <= addDays(today, 6)));
  const played = games.filter(g => g.date < today && hasScore(g));
  const last = played.length ? played[played.length - 1].date : today;
  $("#results").innerHTML = gamesByDay(played.filter(g => g.date > addDays(last, -7)).reverse());

  const divs = (standings && standings.divisions) || [];
  if (!divs.length) { $("#table").innerHTML = `<div class="empty">No standings yet.</div>`; return; }
  const tabs = $("#divTabs");
  tabs.innerHTML = divs.map((d, i) => `<button role="tab" aria-selected="${i === divTab}" data-i="${i}">${esc(d.name)}</button>`).join("");
  tabs.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    divTab = +b.dataset.i;
    $$("button", tabs).forEach(x => x.setAttribute("aria-selected", x === b));
    drawTable(divs[divTab]);
  });
  drawTable(divs[divTab]);
};

function drawTable(div) {
  $("#table").innerHTML = `<div class="table-wrap"><table>
    <caption class="sr-only">${esc(div.name)} standings</caption>
    <thead><tr><th class="rank">#</th><th class="team">Team</th><th>GP</th><th>W</th><th>D</th><th>L</th><th class="hide-narrow">GF</th><th class="hide-narrow">GA</th><th class="hide-xs">+/-</th><th>Pts</th></tr></thead>
    <tbody>${div.rows.map((r, i) => `<tr><td class="rank">${i + 1}</td><td class="team"><b>${esc(r.team)}</b></td>
      <td>${r.gp}</td><td>${r.w}</td><td>${r.t}</td><td>${r.l}</td><td class="hide-narrow">${r.gf}</td><td class="hide-narrow">${r.ga}</td><td class="hide-xs">${r.diff > 0 ? "+" : ""}${r.diff}</td><td class="pts">${r.pts}</td></tr>`).join("")}</tbody>
  </table></div>`;
}
