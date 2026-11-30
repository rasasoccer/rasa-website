/* News page: every item in content/news.json, newest first. */
window.pageInit = () => fill("#news", async () => {
  const { items } = await content("news");
  return items.map(n => `<article class="card news-item">
    <time datetime="${esc(n.date)}">${esc(fmtDate(n.date, { year: "numeric", month: "long", day: "numeric" }))}</time>${draftTag(n)}
    <h3>${esc(n.title)}</h3>${paras(n.body)}
  </article>`).join("") || `<div class="empty">No news yet.</div>`;
});
