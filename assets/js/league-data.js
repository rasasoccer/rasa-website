/* League data: clubs, games, standings and player stats.
   Games, standings and rosters come from the RASA app (dataUrl in content/site.json), which copies them
   from rasasoccer.ca every few hours, so there's only one copy of the data. Club codes, colours and crests
   come from content/clubs.json.

   Quirk carried over from the app: in games.json, "home" is the team rasasoccer.ca lists FIRST, which is
   really the away side. This file sorts that out once: use g.home / g.away / g.hs / g.as from leagueData(). */

const DIVISIONS = {
  d1: { name: "Division 1", short: "Div 1", color: "var(--d1)" },
  d2: { name: "Division 2", short: "Div 2", color: "var(--d2)" },
  m:  { name: "Masters",    short: "Masters", color: "var(--ms)" },
  lc: { name: "League's Cup", short: "Cup", color: "var(--cup)" }
};
const DIV_ORDER = ["d1", "d2", "m"];
const divFromNumber = n => {
  const p = String(n || "").trim().toLowerCase();
  return p.startsWith("lc") ? "lc" : p.startsWith("d1") ? "d1" : p.startsWith("d2") ? "d2" : p.startsWith("m") ? "m" : null;
};
const divFromName = n => /masters/i.test(n) ? "m" : /2/.test(n) ? "d2" : /1/.test(n) ? "d1" : null;

const _get = (base, f) => fetch(base + f, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(f + ": " + r.status); return r.json(); });
const dataBase = site => window.RASA_DATA_URL || site.dataUrl;

let _league;
function leagueData(site) {
  if (_league) return _league;
  const base = dataBase(site);
  _league = Promise.all([_get(base, "games.json"), _get(base, "standings.json").catch(() => null), content("clubs").catch(() => ({ clubs: [] }))])
    .then(([g, s, c]) => buildLeague(g, s, c.clubs || []));
  return _league;
}

function buildLeague(g, s, clubList) {
  const byKey = {}, byName = {};
  const tidy = t => t.toLowerCase().replace(/\b[a-z]/g, x => x.toUpperCase()).replace(/\b(Fc|Ac|Rfc|Epfc|Rufc)\b/g, x => x.toUpperCase());
  const addClub = c => { byKey[c.key] = c; byName[c.name.toLowerCase()] = c; return c; };
  clubList.forEach(c => addClub({ ...c, code: c.code || c.name.slice(0, 3).toUpperCase() }));
  // a club in the schedule that isn't in clubs.json yet still gets a plain badge
  const clubFor = raw => {
    const k = String(raw || "").toUpperCase().trim();
    if (!k) return null;
    if (byKey[k]) return byKey[k];
    // Cup placeholders like "WINNER LC5": a grey "TBD" badge, never listed as a club
    const w = /^(WINNER|LOSER)\s+(.+)$/.exec(k);
    if (w) return (byKey[k] = { key: k, name: `${w[1][0]}${w[1].slice(1).toLowerCase()} of ${w[2].replace(/^LC-?/, "Cup ")}`, code: "TBD", color: "#9aa5a0", logo: "", placeholder: true });
    const stem = k.replace(/\.$/, "");
    const hit = Object.values(byKey).find(c => c.name.toUpperCase().startsWith(stem));
    if (hit) return (byKey[k] = hit);
    return addClub({ key: k, name: tidy(stem), code: stem.replace(/[^A-Z]/g, "").slice(0, 3), color: "#4b5563", logo: "" });
  };
  const games = (g.games || []).map((x, i) => {
    const home = clubFor(x.away), away = clubFor(x.home);           // see the quirk above
    const hs = x.awayScore, as = x.homeScore;
    const played = hs !== null && hs !== undefined && as !== null && as !== undefined;
    return { id: i, date: x.date, time: x.time || "00:00", venue: x.venue || "", div: divFromNumber(x.number), number: x.number,
             home, away, hs: played ? +hs : null, as: played ? +as : null, played };
  }).filter(x => x.home && x.away).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));

  // standings: attach each row to its club; clubs get their division, position and points
  const tables = ((s && s.divisions) || []).map(d => {
    const div = divFromName(d.name);
    const rows = d.rows.map((r, i) => {
      const club = byName[r.team.toLowerCase()] || Object.values(byKey).find(c => c.name.toLowerCase() === r.team.toLowerCase()) || clubFor(r.team);
      Object.assign(club, { div, pos: i + 1, pts: r.pts });
      return { ...r, pos: i + 1, club };
    });
    return { div, name: DIVISIONS[div] ? DIVISIONS[div].name : d.name, rows };
  });
  // a club's division also follows from its league games, for clubs not yet in the standings
  games.forEach(x => { if (x.div && x.div !== "lc") [x.home, x.away].forEach(c => { if (!c.div) c.div = x.div; }); });

  const clubs = Object.values(byKey).filter((c, i, a) => a.indexOf(c) === i && !c.placeholder && (c.div || games.some(x => x.home === c || x.away === c)))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { games, tables, clubs, updatedAt: g.updatedAt, season: g.season || (s && s.season) };
}

// Player stats (goals, assists) from the app's rosters. Only loaded by pages that need them.
let _rosters;
function rosterData(site) {
  if (!_rosters) _rosters = Promise.all([_get(dataBase(site), "rosters.json"), leagueData(site)]).then(([r, L]) => {
    const players = [];
    Object.entries(r.teams || {}).forEach(([key, t]) => {
      const club = L.clubs.find(c => c.key === key) || L.clubs.find(c => c.name.toLowerCase() === String(t.name).toLowerCase());
      (t.players || []).forEach(p => players.push({ name: p.name, number: p.number, gp: +p.gp || 0, g: +p.g || 0, a: +p.a || 0, photo: p.photo || "", club }));
    });
    return { players, teams: r.teams || {} };
  });
  return _rosters;
}

/* ---------- Small helpers used by several pages ---------- */
const fmtTime = t => { const [h, m] = String(t || "00:00").split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const addDays = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const appTeamUrl = (site, club) => `${site.appUrl}#team/${encodeURIComponent(club.key)}`;
const clubUrl = club => `${ROOT}clubs/#${encodeURIComponent(club.code)}`;

// A club badge: the club's crest image if there is one, otherwise a shield in the club colour with its code.
function badge(club, size = "") {
  if (!club) return "";
  const cls = `badge${size ? " " + size : ""}`;
  if (club.logo) return `<span class="${cls}"><img src="${ROOT}assets/img/clubs/${esc(club.logo)}" alt="" loading="lazy"></span>`;
  const code = esc(club.code);
  return `<span class="${cls}" title="${esc(club.name)}"><svg viewBox="0 0 28 32" aria-hidden="true">
    <path d="M14 1.2 26.2 5.3V15c0 8-5.6 13.4-12.2 15.9C7.4 28.4 1.8 23 1.8 15V5.3Z" fill="${esc(club.color)}"/>
    <path d="M14 3.4 24.2 6.8V15c0 6.8-4.6 11.4-10.2 13.7C8.4 26.4 3.8 21.8 3.8 15V6.8Z" fill="none" stroke="rgba(255,255,255,.55)" stroke-width=".9"/>
    <text x="14" y="18.6" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-weight="900" font-size="${code.length > 2 ? 8 : 10}" fill="#fff" letter-spacing=".2">${code}</text>
  </svg></span>`;
}
const divTag = div => DIVISIONS[div] ? `<span class="div-tag" style="--c:${DIVISIONS[div].color}">${esc(DIVISIONS[div].short)}</span>` : "";

// Last five results for a club, oldest first: ["W","D","L",...]
function formOf(L, club, n = 5) {
  return L.games.filter(g => g.played && g.div !== "lc" && (g.home === club || g.away === club)).slice(-n).map(g => {
    const us = g.home === club ? g.hs : g.as, them = g.home === club ? g.as : g.hs;
    return us > them ? "W" : us < them ? "L" : "D";
  });
}
const formHtml = f => `<span class="form">${f.map(r => `<i class="${r}" title="${{ W: "Win", D: "Draw", L: "Loss" }[r]}">${r}</i>`).join("")}</span>`;

// One fixture or result, home team first
function fixtureCard(g) {
  const late = !g.played && g.date < todayISO();   // played, but the score isn't in yet
  const score = g.played ? `<span class="score">${g.hs} – ${g.as}</span>` : `<span class="ko">${late ? "TBC" : esc(fmtTime(g.time))}</span>`;
  const sc = (n) => g.played ? `<b class="sc">${n}</b>` : "";
  return `<div class="fx">
    <a class="t home"${g.home.placeholder ? "" : ` href="${clubUrl(g.home)}"`}><span>${esc(g.home.name)}</span>${badge(g.home)}${sc(g.hs)}</a>
    <div class="mid">${score}</div>
    <a class="t away"${g.away.placeholder ? "" : ` href="${clubUrl(g.away)}"`}>${badge(g.away)}<span>${esc(g.away.name)}</span>${sc(g.as)}</a>
    <div class="meta">${divTag(g.div)}<span>${g.played ? "Full time · " : late ? "Score to be updated · " : ""}${esc(g.venue)}</span></div>
  </div>`;
}
function fixturesByDay(list, newestFirst = false) {
  if (!list.length) return `<div class="empty">No games in this period.</div>`;
  const days = {};
  list.forEach(g => (days[g.date] = days[g.date] || []).push(g));
  let entries = Object.entries(days);
  if (newestFirst) entries = entries.reverse();
  return entries.map(([date, gs]) => `<div class="fx-day">
      <h3 class="fx-day-head">${esc(fmtDate(date, { weekday: "long", month: "long", day: "numeric" }))}</h3>
      <div class="fx-list">${gs.map(fixtureCard).join("")}</div>
    </div>`).join("");
}

// Player photo, or their initials if there isn't one (or it fails to load)
const initials = n => String(n).split(/\s+/).filter(Boolean).map(w => w[0]).join("").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 2);
const photo = p => p.photo
  ? `<img class="ph" src="${esc(p.photo)}" alt="" loading="lazy" onerror="this.outerHTML='<span class=&quot;ph&quot;>${initials(p.name)}</span>'">`
  : `<span class="ph">${initials(p.name)}</span>`;
