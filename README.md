# RASA website (prototype)

The new public website for the **Richmond Adult Soccer Association**, being built at
**new.rasasoccer.ca**. The current site stays at rasasoccer.ca until the board decides this one is ready.

The league app at **app.rasasoccer.ca** is a separate project (`rasa-app`). This website reads the
schedule and standings from the app, so there's only one copy of the league data.

## Trying it on your computer
1. Download the project (green **Code** button → Download ZIP, or `git clone`).
2. In the project folder run `python3 -m http.server 8000`.
3. Open http://localhost:8000.

## How we work together
- `main` is what's live at new.rasasoccer.ca. **Nobody pushes straight to `main`.**
- For each change: make a branch (e.g. `join-page-fees`), commit there, open a pull request.
  The check runs automatically; the league president reviews and merges.
- Keep pull requests small and about one thing, so two people rarely edit the same file at once.
- Before starting something bigger, open an Issue (or message the group) so work isn't doubled up.

## Changing the words, without touching code
Most text lives in `content/` as simple JSON files. Edit the text between the quotes:

| File | What's in it |
|---|---|
| `content/site.json` | League name, season, links (app, registration), contact email, social media |
| `content/news.json` | News posts (newest first). The newest is the big story on the home page; add a photo to `assets/img/news/` and its name as `image` |
| `content/clubs.json` | Each club's 3-letter code, badge colour, and crest image (`assets/img/clubs/`) |
| `content/join.json` | The Join page: steps and questions |
| `content/fields.json` | Fields, addresses, pitches, map links |
| `content/rules.json` | Rules sections and documents |
| `content/board.json` | Board roles (first names only) and league role emails |
| `content/sponsors.json` | Sponsors (logos go in `assets/img/sponsors/`) |

Anything marked `"draft": true` shows a yellow **Draft** tag until the board confirms it. Change it to
`false` (or remove it) once it's final.

## Where the code is
See [CLAUDE.md](CLAUDE.md) for the full map and the rules.
