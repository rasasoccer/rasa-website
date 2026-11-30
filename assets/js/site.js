/* Shared code for every page: the header and menu, the footer, and small helpers.
   Loads first on every page. Page code lives in assets/js/pages/<page>.js and runs after this file.

   Each page's <body> has data-page="<name>" (to highlight the menu) and data-root="" or "../"
   (the path back to the site's top folder), so the site works from any folder or address. */

const ROOT = document.body.dataset.root || "";
const PAGE = document.body.dataset.page || "";

// The main menu. To add a page: create <folder>/index.html (copy an existing page) and add it here.
const NAV = [
  { page: "home",     label: "Home",     href: "" },
  { page: "league",   label: "Schedule", href: "league/" },
  { page: "join",     label: "Join",     href: "join/" },
  { page: "fields",   label: "Fields",   href: "fields/" },
  { page: "rules",    label: "Rules",    href: "rules/" },
  { page: "about",    label: "About",    href: "about/" },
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

function renderHeader(site) {
  const head = $("#site-head");
  if (!head) return;
  const links = NAV.map(n => `<a href="${ROOT}${n.href}"${n.page === PAGE ? ' aria-current="page"' : ""}>${esc(n.label)}</a>`).join("");
  head.className = "site-head";
  head.innerHTML = `
    <div class="wrap">
      <a class="brand" href="${ROOT}">
        <img src="${ROOT}assets/img/crest.svg" alt="" width="48" height="48">
        <div><b>${esc(site.short)}</b><span>${esc(site.name)}</span></div>
      </a>
      <button class="menu-btn" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
      </button>
      <nav class="nav" id="site-nav" aria-label="Main">${links}<a class="nav-app" href="${esc(site.appUrl)}">Open the app</a></nav>
    </div>`;
  const btn = $(".menu-btn", head);
  btn.addEventListener("click", () => {
    const open = head.classList.toggle("open");
    btn.setAttribute("aria-expanded", open);
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape") { head.classList.remove("open"); btn.setAttribute("aria-expanded", false); } });
}

function renderFooter(site) {
  const foot = $("#site-foot");
  if (!foot) return;
  const social = (site.social || []).filter(s => s.url);
  foot.className = "site-foot";
  foot.innerHTML = `
    <div class="wrap">
      <div class="about-col">
        <div class="crest-row"><img src="${ROOT}assets/img/crest.svg" alt="" width="44" height="44"><b>${esc(site.name)}</b></div>
        <p>${esc(site.tagline)}. A volunteer-run, non-profit society.</p>
      </div>
      <div><b>League</b><ul>
        <li><a href="${ROOT}league/">Schedule &amp; standings</a></li>
        <li><a href="${ROOT}join/">Join the league</a></li>
        <li><a href="${ROOT}fields/">Fields</a></li>
        <li><a href="${ROOT}rules/">Rules</a></li>
      </ul></div>
      <div><b>More</b><ul>
        <li><a href="${esc(site.appUrl)}">RASA app</a></li>
        <li><a href="${ROOT}about/">About &amp; board</a></li>
        <li><a href="${ROOT}contact/">Contact</a></li>
        ${social.map(s => `<li><a href="${esc(s.url)}">${esc(s.name)}</a></li>`).join("")}
      </ul></div>
      <div class="fine">© ${new Date().getFullYear()} ${esc(site.name)}</div>
    </div>`;
}

// Shared start-up: header, footer, then the page's own code (each page defines window.pageInit).
const SITE = content("site");
SITE.then(site => {
  renderHeader(site);
  renderFooter(site);
  if (typeof window.pageInit === "function") window.pageInit(site);
}).catch(e => {
  console.error(e);
  const m = $("main");
  if (m) m.insertAdjacentHTML("afterbegin", `<div class="wrap"><div class="empty" style="margin-top:20px">The site couldn’t load. Please refresh the page.</div></div>`);
});
