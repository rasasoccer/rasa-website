/* Contact page: the general league email (content/site.json) and board role emails (content/board.json).
   Only league role addresses (like stats@rasasoccer.ca); never personal emails. */
window.pageInit = site => fill("#contacts", async () => {
  const b = await content("board");
  const cards = [];
  cards.push(`<div class="card contact-card"><p class="role">General questions${site.contactEmail ? "" : ' <span class="draft">Draft</span>'}</p>
    ${site.contactEmail ? `<a href="mailto:${esc(site.contactEmail)}">${esc(site.contactEmail)}</a>` : `<p class="muted">League email to be added.</p>`}</div>`);
  b.people.filter(p => p.email).forEach(p => cards.push(`<div class="card contact-card"><p class="role">${esc(p.role)}${draftTag(p)}</p>
    <a href="mailto:${esc(p.email)}">${esc(p.email)}</a></div>`));
  cards.push(`<div class="card contact-card"><p class="role">Game reports</p><p class="muted">Referees and managers send reports through the app.</p>
    <a class="btn btn-ghost" href="${esc(site.appUrl)}">Open the app</a></div>`);
  return cards.join("");
});
