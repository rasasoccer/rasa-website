/* Rules page: content/rules.json. */
window.pageInit = () => {
  fill("#rules", async () => (await content("rules")).sections.map(s =>
    `<section class="rule"><h2>${esc(s.title)}${draftTag(s)}</h2>${paras(s.body)}</section>`).join(""));
  fill("#docs", async () => (await content("rules")).docs.map(d =>
    `<li>${d.url ? `<a href="${esc(d.url)}">${esc(d.title)}</a>` : `${esc(d.title)} <span class="muted">(coming soon)</span>`}${draftTag(d)}</li>`).join(""));
};
