/* About page: content/board.json. First names and titles only (privacy rule). */
window.pageInit = () => fill("#board", async () => {
  const b = await content("board");
  $("#intro").textContent = b.intro;
  return b.people.map(p => `<div class="card person">
    <p class="role">${esc(p.role)}${draftTag(p)}</p>
    <p class="name">${esc(p.name || "To be announced")}</p>
    ${p.email ? `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : ""}
  </div>`).join("");
});
