/* Clubs page: every club by division with its position, form and managers (first names only),
   and links to its fixtures and its team page in the app. Each card has id = club code, so clubs/#HAM jumps to it. */
window.pageInit = async site => {
  let L, R = { teams: {} };
  try { L = await leagueData(site); }
  catch (e) { console.error(e); $("#clubs").innerHTML = `<div class="empty">The clubs couldn’t be loaded. Please try again later.</div>`; return; }
  try { R = await rosterData(site); } catch (e) { console.error(e); }
  const staffOf = c => {
    const t = R.teams[c.key] || Object.values(R.teams).find(x => String(x.name).toLowerCase() === c.name.toLowerCase());
    return t && t.staff ? t.staff.filter(s => /manager|coach|captain/i.test(s.role)).map(s => String(s.name).split(/\s+/)[0]) : [];
  };
  const groups = DIV_ORDER.map(d => [d, L.clubs.filter(c => c.div === d).sort((a, b) => (a.pos || 99) - (b.pos || 99))]).filter(([, cs]) => cs.length);
  $("#clubs").innerHTML = groups.map(([d, cs]) => `<div class="div-block">
    <div class="section-head"><h2>${esc(DIVISIONS[d].name)}</h2><a class="see-all" href="${ROOT}table/#${d}">Table</a></div>
    <div class="club-grid">${cs.map(c => {
      const staff = staffOf(c), f = formOf(L, c);
      return `<article class="club-card" id="${esc(c.code)}" style="--c:${esc(c.color)}">
        <div class="cc-top">${badge(c, "lg")}<div><h3>${esc(c.name)}</h3><div class="pos">${c.pos ? `${ordinal(c.pos)} · ${c.pts} pts` : esc(DIVISIONS[d].name)}</div></div></div>
        <div class="cc-body">
          ${f.length ? `<div class="cc-row"><span class="k">Form</span>${formHtml(f)}</div>` : ""}
          ${staff.length ? `<div class="cc-row"><span class="k">${staff.length > 1 ? "Managers" : "Manager"}</span><span>${esc(staff.join(", "))}</span></div>` : ""}
        </div>
        <div class="cc-foot"><a class="btn btn-ghost" href="${ROOT}matches/?club=${encodeURIComponent(c.code)}">Matches</a>
          <a class="btn btn-primary" href="${esc(appTeamUrl(site, c))}">Team page</a></div>
      </article>`; }).join("")}</div></div>`).join("");
  if (location.hash) { const el = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (el) el.scrollIntoView(); }
};
const ordinal = n => n + (["th", "st", "nd", "rd"][(n % 100 - 20) % 10] || ["th", "st", "nd", "rd"][n % 100] || "th");
