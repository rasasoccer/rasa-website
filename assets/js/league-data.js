/* League data (schedule and standings), read from the RASA app so there's only one copy.
   The app's sync bot copies it from rasasoccer.ca every few hours; dataUrl in content/site.json says where.

   Quirk carried over from the app: in games.json, "home" is the team rasasoccer.ca lists FIRST, which is
   really the away side. Use homeTeam(g) / awayTeam(g) below rather than g.home / g.away. */

const DIVISIONS = {
  d1: { name: "Division 1", short: "Div 1", color: "var(--d1)" },
  d2: { name: "Division 2", short: "Div 2", color: "var(--d2)" },
  m:  { name: "Masters",    short: "Masters", color: "var(--ms)" },
  lc: { name: "League's Cup", short: "Cup", color: "var(--cup)" }
};
const divOf = g => {
  const p = String(g.number || "").trim().toLowerCase();
  if (p.startsWith("lc")) return "lc";
  if (p.startsWith("d1")) return "d1";
  if (p.startsWith("d2")) return "d2";
  if (p.startsWith("m")) return "m";
  return null;
};

let _league;
function leagueData(site) {
  if (!_league) {
    const base = window.RASA_DATA_URL || site.dataUrl;
    const get = f => fetch(base + f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f + ": " + r.status); return r.json(); });
    _league = Promise.all([get("games.json"), get("standings.json").catch(() => null)]).then(([g, s]) => {
      const names = (s && s.divisions || []).flatMap(d => d.rows.map(r => r.team));
      const full = teamNamer(names);
      const games = (g.games || []).map(x => ({ ...x, div: divOf(x), homeName: full(x.away), awayName: full(x.home) }));
      return { games, standings: s, updatedAt: g.updatedAt, season: g.season };
    });
  }
  return _league;
}
const homeTeam = g => g.homeName;
const awayTeam = g => g.awayName;

// The schedule shortens long names ("RICHMOND ATHLE."); match them to the full names in the standings.
function teamNamer(fullNames) {
  const up = fullNames.map(n => [n.toUpperCase(), n]);
  const cache = {};
  const tidy = s => s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()).replace(/\bFc\b/g, "FC").replace(/\bAc\b/g, "AC");
  return raw => {
    const k = String(raw || "").toUpperCase().trim();
    if (!k) return "To be decided";
    if (k in cache) return cache[k];
    const stem = k.replace(/\.$/, "").trim();
    const hit = up.find(([u]) => u === k) || up.find(([u]) => u.startsWith(stem));
    return (cache[k] = hit ? hit[1] : tidy(stem));
  };
}

const hasScore = g => g.homeScore !== null && g.homeScore !== undefined && g.awayScore !== null && g.awayScore !== undefined;
const fmtTime = t => { const [h, m] = String(t || "00:00").split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

// One game as a row: time, teams (home first), score or venue, division tag
function gameRow(g) {
  const d = DIVISIONS[g.div];
  const score = hasScore(g) ? `<span class="g-score">${+g.awayScore} – ${+g.homeScore}</span>` : `<span class="g-time">${fmtTime(g.time)}</span>`;
  return `<li class="game">
    ${score}
    <span class="g-teams"><b>${esc(homeTeam(g))}</b><span class="vs">vs</span><b>${esc(awayTeam(g))}</b></span>
    <span class="g-meta">${d ? `<span class="div-tag" style="--c:${d.color}">${esc(d.short)}</span>` : ""}${esc(g.venue || "")}</span>
  </li>`;
}

// Games grouped by date, as headed lists
function gamesByDay(list) {
  if (!list.length) return `<div class="empty">No games in this period.</div>`;
  const days = {};
  list.forEach(g => (days[g.date] = days[g.date] || []).push(g));
  return Object.entries(days).map(([date, gs]) => `
    <div class="day">
      <h3 class="day-head">${esc(fmtDate(date, { weekday: "long", month: "long", day: "numeric" }))}</h3>
      <ul class="games">${gs.sort((a, b) => a.time.localeCompare(b.time)).map(gameRow).join("")}</ul>
    </div>`).join("");
}
