/* Home page: this week's games (from the app's data) and the latest news. */
window.pageInit = site => {
  $("#season").textContent = `${site.season} season · Richmond, BC`;
  $$("#appLink").forEach(a => (a.href = site.appUrl));

  // Next 7 days of games; if there are none (between seasons), the last week's results
  fill("#week", async () => {
    const { games } = await leagueData(site);
    const today = todayISO(), end = addDays(today, 6);
    let list = games.filter(g => g.date >= today && g.date <= end);
    if (!list.length) {
      const past = games.filter(g => g.date < today && hasScore(g));
      const last = past.length ? past[past.length - 1].date : null;
      list = last ? past.filter(g => g.date > addDays(last, -7)) : [];
      if (list.length) $("#week").previousElementSibling.querySelector("h2").textContent = "Latest results";
    }
    return gamesByDay(list);
  });

  fill("#news", async () => {
    const { items } = await content("news");
    return items.slice(0, 3).map(newsCard).join("") || `<div class="empty">No news yet.</div>`;
  });
};

const newsCard = n => `<article class="card news-item">
  <time datetime="${esc(n.date)}">${esc(fmtDate(n.date, { year: "numeric", month: "long", day: "numeric" }))}</time>${draftTag(n)}
  <h3>${esc(n.title)}</h3>${paras(n.body)}
</article>`;
