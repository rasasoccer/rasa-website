/* Sponsors page: content/sponsors.json. Logos go in assets/img/sponsors/. */
window.pageInit = site => fill("#sponsors", async () => {
  const s = await content("sponsors");
  const list = s.items.map(x => `<a class="card sponsor" href="${esc(x.url || "#")}" target="_blank" rel="noopener">
    ${x.logo ? `<img src="${ROOT}assets/img/sponsors/${esc(x.logo)}" alt="${esc(x.name)}">` : `<h3>${esc(x.name)}</h3>`}</a>`).join("");
  const pitch = `<div class="card pitch-card"><h2>Become a sponsor</h2><p class="muted">${esc(s.pitch)}</p>
    <a class="btn btn-primary" href="${ROOT}contact/">Get in touch</a></div>`;
  return (list ? `<div class="grid" style="margin-bottom:24px">${list}</div>` : "") + pitch;
});
