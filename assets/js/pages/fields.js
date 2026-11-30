/* Fields page: content/fields.json. */
window.pageInit = () => fill("#fields", async () => (await content("fields")).items.map(f => `
  <div class="card field-card">
    <h3>${esc(f.name)}${draftTag(f)}</h3>
    <p class="addr">${esc(f.address)}</p>
    ${f.pitches && f.pitches.length ? `<div class="pitches">${f.pitches.map(p => `<span>${esc(p)}</span>`).join("")}</div>` : ""}
    ${f.map ? `<a class="btn btn-ghost" href="${esc(f.map)}" target="_blank" rel="noopener">Directions</a>` : ""}
  </div>`).join(""));
