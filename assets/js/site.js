/* Shared code for every page: the club strip, header and menu, the match strip, the footer, and small helpers.
   Load order on every page: site.js, then league-data.js, then the page's own assets/js/pages/<page>.js
   (which defines window.pageInit). Start-up at the bottom of this file runs once everything has loaded.

   Each page's <body> has data-page="<name>" (to highlight the menu) and data-root="" or "../"
   (the path back to the site's top folder), so the site works from any folder or address. */

const ROOT = document.body.dataset.root || "";
const PAGE = document.body.dataset.page || "";

// The main menu. To add a page: create <folder>/index.html (copy an existing page) and add it here.
const NAV = [
  { page: "matches", label: "Matches", href: "matches/" },
  { page: "table",   label: "Table",   href: "table/" },
  { page: "stats",   label: "Stats",   href: "stats/" },
  { page: "clubs",   label: "Clubs",   href: "clubs/" },
  { page: "news",    label: "News",    href: "news/" }
];
// Under "More" (and in the phone menu)
const NAV_MORE = [
  { page: "join",     label: "Join the league", href: "join/" },
  { page: "fields",   label: "Fields",   href: "fields/" },
  { page: "rules",    label: "Rules",    href: "rules/" },
  { page: "about",    label: "About & board", href: "about/" },
  { page: "sponsors", label: "Sponsors", href: "sponsors/" },
  { page: "contact",  label: "Contact",  href: "contact/" }
];

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// Text with blank-line paragraphs -> <p> tags (content files use "\n\n" between paragraphs)
const paras = s => String(s || "").split(/\n\s*\n/).map(p => `<p>${esc(p.trim())}</p>`).join("");
// "Draft" tag for content the board hasn't confirmed yet
const draftTag = item => item && item.draft ? ` <span class="draft" title="Still to be confirmed by the board">Draft</span>` : "";
const fmtDate = (iso, opts = { weekday: "short", month: "short", day: "numeric" }) =>
  new Date(iso + "T12:00:00").toLocaleDateString("en-CA", opts);

// Content files (content/*.json) are loaded once and shared.
const _content = {};
function content(name) {
  if (!_content[name]) _content[name] = fetch(`${ROOT}content/${name}.json`, { cache: "no-cache" }).then(r => {
    if (!r.ok) throw new Error(`content/${name}.json: ${r.status}`);
    return r.json();
  });
  return _content[name];
}

// Fill an element, or show a friendly message if loading failed.
async function fill(sel, render) {
  const el = typeof sel === "string" ? $(sel) : sel;
  if (!el) return;
  try { el.innerHTML = await render(); }
  catch (e) { console.error(e); el.innerHTML = `<div class="empty">This section couldn’t be loaded. Please try again later.</div>`; }
}

const chevron = `<svg width="12" height="8" viewBox="0 0 12 8" aria-hidden="true"><path d="M1 1.5l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;

function renderHeader(site) {
  const head = $("#site-head");
  if (!head) return;
  const inMore = NAV_MORE.some(n => n.page === PAGE);
  const links = NAV.map(n => `<a href="${ROOT}${n.href}"${n.page === PAGE ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
  const more = NAV_MORE.map(n => `<a href="${ROOT}${n.href}"${n.page === PAGE ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
  head.className = "site-head";
  head.innerHTML = `
    <div class="wrap">
      <a class="brand" href="${ROOT}" aria-label="${esc(site.name)} home">
        <img src="${ROOT}assets/img/crest.svg" alt="" width="52" height="52"><b>${esc(site.short)}</b>
      </a>
      <nav class="nav" id="site-nav" aria-label="Main">${links}
        <div class="more${inMore ? " current" : ""}">
          <button type="button" aria-expanded="false" aria-haspopup="true">More ${chevron}</button>
          <div class="more-menu">${more}<a href="${esc(site.appUrl)}">RASA app</a></div>
        </div>
      </nav>
      <div class="head-cta">
        <a class="app-link" href="${esc(site.appUrl)}">Open the app</a>
        <a class="btn-join" href="${ROOT}join/">Join</a>
        <button class="menu-btn" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
        </button>
      </div>
    </div>`;
  const btn = $(".menu-btn", head), moreEl = $(".more", head), moreBtn = $(".more > button", head);
  const closeAll = () => { head.classList.remove("open"); btn.setAttribute("aria-expanded", false); moreEl.classList.remove("open"); moreBtn.setAttribute("aria-expanded", false); };
  btn.addEventListener("click", () => { const open = head.classList.toggle("open"); btn.setAttribute("aria-expanded", open); });
  moreBtn.addEventListener("click", e => { e.stopPropagation(); const open = moreEl.classList.toggle("open"); moreBtn.setAttribute("aria-expanded", open); });
  document.addEventListener("click", e => { if (!moreEl.contains(e.target)) { moreEl.classList.remove("open"); moreBtn.setAttribute("aria-expanded", false); } });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeAll(); });
}

// Strip of club badges above the header (computers and tablets)
function renderClubStrip(L) {
  const strip = $("#club-strip");
  if (!strip || !L.clubs.length) return;
  strip.className = "club-strip";
  const sorted = DIV_ORDER.flatMap(d => L.clubs.filter(c => c.div === d)).concat(L.clubs.filter(c => !DIV_ORDER.includes(c.div)));
  strip.innerHTML = `<div class="wrap"><span class="lbl">Clubs</span>${sorted.map(c => `<a href="${clubUrl(c)}" aria-label="${esc(c.name)}">${badge(c)}</a>`).join("")}</div>`;
}

// Match strip under the header: the next 12 games, or the latest results between matchdays
function renderTicker(L) {
  const el = $("#ticker");
  if (!el) return;
  const today = todayISO();
  const next = L.games.filter(g => g.date >= today && !g.played).slice(0, 12);
  const recent = L.games.filter(g => g.played).slice(-8);
  const list = next.length >= 4 ? next : recent.concat(next);
  if (!list.length) return;
  const row = (g, side) => {
    const c = g[side], s = side === "home" ? g.hs : g.as, o = side === "home" ? g.as : g.hs;
    return `<div class="tk-row${g.played && s < o ? " lost" : ""}">${badge(c, "sm")}<span class="code">${esc(c.code)}</span>${g.played ? `<span class="sc">${s}</span>` : ""}</div>`;
  };
  el.className = "ticker";
  el.innerHTML = `<div class="wrap">
    <div class="ticker-title">${next.length >= 4 ? "Next<br>matches" : "Latest<br>results"}<a href="${ROOT}matches/">All matches</a></div>
    <button class="tk-arrow" data-dir="-1" aria-label="Earlier games" disabled><svg width="10" height="16" viewBox="0 0 10 16"><path d="M8 2 2 8l6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
    <div class="ticker-track">${list.map(g => `<a class="tk" href="${ROOT}matches/" title="${esc(g.home.name)} vs ${esc(g.away.name)} · ${esc(g.venue)}">
      <div class="tk-when"><span>${esc(fmtDate(g.date, { weekday: "short", month: "short", day: "numeric" }))}</span>${g.played ? '<span class="ft">FT</span>' : `<span>${esc(fmtTime(g.time))}</span>`}</div>
      ${row(g, "home")}${row(g, "away")}</a>`).join("")}</div>
    <button class="tk-arrow" data-dir="1" aria-label="Later games"><svg width="10" height="16" viewBox="0 0 10 16"><path d="M2 2l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2"/></svg></button>
  </div>`;
  const track = $(".ticker-track", el), [prev, nextBtn] = $$(".tk-arrow", el);
  const sync = () => { prev.disabled = track.scrollLeft < 4; nextBtn.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4; };
  $$(".tk-arrow", el).forEach(b => b.addEventListener("click", () => track.scrollBy({ left: +b.dataset.dir * track.clientWidth * 0.8, behavior: "smooth" })));
  track.addEventListener("scroll", sync, { passive: true });
  sync();
}

function renderFooter(site, L) {
  const foot = $("#site-foot");
  if (!foot) return;
  const social = (site.social || []).filter(s => s.url);
  const clubs = L ? DIV_ORDER.flatMap(d => L.clubs.filter(c => c.div === d)) : [];
  foot.className = "site-foot";
  foot.innerHTML = `
    ${clubs.length ? `<div class="foot-top"><div class="wrap"><b>Clubs</b><div class="foot-clubs">${clubs.map(c => `<a href="${clubUrl(c)}" aria-label="${esc(c.name)}">${badge(c)}</a>`).join("")}</div></div></div>` : ""}
    <div class="foot-main"><div class="wrap">
      <div class="foot-about">
        <div class="foot-brand"><img src="${ROOT}assets/img/crest.svg" alt="" width="56" height="56"><b>${esc(site.name)}</b></div>
        <p>${esc(site.tagline)}. A volunteer-run, non-profit society.</p>
        <a class="btn btn-accent" href="${ROOT}join/">Join the league</a>
      </div>
      <div><h4>League</h4><ul>
        <li><a href="${ROOT}matches/">Matches</a></li><li><a href="${ROOT}table/">Table</a></li>
        <li><a href="${ROOT}stats/">Stats</a></li><li><a href="${ROOT}clubs/">Clubs</a></li></ul></div>
      <div><h4>RASA</h4><ul>
        <li><a href="${ROOT}news/">News</a></li><li><a href="${ROOT}about/">About &amp; board</a></li>
        <li><a href="${ROOT}rules/">Rules</a></li><li><a href="${ROOT}fields/">Fields</a></li></ul></div>
      <div><h4>Get in touch</h4><ul>
        <li><a href="${ROOT}contact/">Contact</a></li><li><a href="${ROOT}sponsors/">Sponsors</a></li>
        <li><a href="${esc(site.appUrl)}">RASA app</a></li>
        ${social.map(s => `<li><a href="${esc(s.url)}">${esc(s.name)}</a></li>`).join("")}</ul></div>
    </div></div>
    <div class="wrap fine">© ${new Date().getFullYear()} ${esc(site.name)}</div>`;
}

// Shared start-up: header right away, then the league data for the club strip, match strip and footer,
// then the page's own code (each page defines window.pageInit(site)).
const SITE = content("site");
SITE.then(site => {
  renderHeader(site);
  renderFooter(site, null);
  if (typeof leagueData === "function") {
    leagueData(site).then(L => { renderClubStrip(L); renderTicker(L); renderFooter(site, L); })
      .catch(e => console.error("League data:", e));
  }
  if (typeof window.pageInit === "function") window.pageInit(site);
}).catch(e => {
  console.error(e);
  const m = $("main");
  if (m) m.insertAdjacentHTML("afterbegin", `<div class="wrap"><div class="empty" style="margin-top:20px">The site couldn’t load. Please refresh the page.</div></div>`);
});
