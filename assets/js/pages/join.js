/* Join page: steps and questions from content/join.json. */
window.pageInit = site => {
  fill("#steps", async () => {
    const j = await content("join");
    $("#intro").textContent = j.intro;
    return j.steps.map(s => {
      const link = s.link === "registration" ? site.registrationUrl : s.link;
      return `<div class="card step-card"><h3>${esc(s.title)}${draftTag(s)}</h3><p>${esc(s.body)}</p>
        ${s.button ? `<a class="btn btn-primary" href="${esc(link)}">${esc(s.button)}</a>` : ""}</div>`;
    }).join("");
  });
  fill("#faq", async () => (await content("join")).faq.map(f =>
    `<details><summary>${esc(f.q)}${draftTag(f)}</summary><p>${esc(f.a)}</p></details>`).join(""));
};
