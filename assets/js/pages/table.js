/* Table page: full standings per division, with form (last five league games). */
window.pageInit = async site => {
  let L;
  try { L = await leagueData(site); }
  catch (e) { console.error(e); $("#table").innerHTML = `<div class="empty">The table couldn’t be loaded. Please try again later.</div>`; return; }
  if (L.updatedAt) $("#updated").textContent = `${L.season || ""} · Updated ${new Date(L.updatedAt).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}`;
  const tables = L.tables.filter(t => t.rows.length);
  if (!tables.length) { $("#table").innerHTML = `<div class="empty">No table yet.</div>`; return; }
  const start = Math.max(0, tables.findIndex(t => t.div === location.hash.slice(1)));
  $("#divTabs").innerHTML = tables.map((t, i) => `<button role="tab" aria-selected="${i === start}" data-i="${i}">${esc(t.name)}</button>`).join("");
  const draw = t => {
    $("#table").innerHTML = `<div class="table-wrap"><table class="lt">
      <caption class="sr-only">${esc(t.name)} table</caption>
      <thead><tr><th class="pos">Pos</th><th class="club">Club</th><th>P</th><th class="hide-xs">W</th><th class="hide-xs">D</th><th class="hide-xs">L</th>
        <th class="hide-sm">GF</th><th class="hide-sm">GA</th><th>GD</th><th>Pts</th><th class="hide-sm">Form</th></tr></thead>
      <tbody>${t.rows.map(r => `<tr><td class="pos">${r.pos}</td>
        <td class="club"><a href="${clubUrl(r.club)}">${badge(r.club)}<span>${esc(r.club.name)}</span></a></td>
        <td>${r.gp}</td><td class="hide-xs">${r.w}</td><td class="hide-xs">${r.t}</td><td class="hide-xs">${r.l}</td><td class="hide-sm">${r.gf}</td><td class="hide-sm">${r.ga}</td>
        <td>${r.diff > 0 ? "+" : ""}${r.diff}</td><td class="pts">${r.pts}</td><td class="hide-sm">${formHtml(formOf(L, r.club))}</td></tr>`).join("")}</tbody>
    </table></div>`;
  };
  $("#divTabs").addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    $$("#divTabs button").forEach(x => x.setAttribute("aria-selected", x === b));
    const t = tables[+b.dataset.i]; draw(t);
    try { history.replaceState(null, "", "#" + t.div); } catch (e) {}
  });
  draw(tables[start]);
};
