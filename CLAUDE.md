# RASA website – guide for helpers (and their Claude)

The prototype of the new public website for the Richmond Adult Soccer Association, published at
**new.rasasoccer.ca** with GitHub Pages. Plain HTML, CSS and JavaScript: no framework, no build step,
nothing to install. Same approach and look as the league app (`rasa-app`, app.rasasoccer.ca).

## How changes go live
- `main` is live at new.rasasoccer.ca (GitHub Pages, deployed from the `main` branch root).
- **Never push straight to `main`.** Make a branch, commit, open a pull request. `tools/check.py`
  runs on every pull request; the league president (CODEOWNERS) reviews and merges.
- One topic per branch and pull request. Two people should avoid editing the same page at the same time.

## Where things are
| Path | What it is |
|---|---|
| `index.html`, `<page>/index.html` | One folder per page: `league/` (Schedule & Standings), `join/`, `fields/`, `rules/`, `about/`, `sponsors/`, `contact/`, `news/`. `404.html` for missing pages. |
| `content/*.json` | All the words and lists that change (news, board, fields, rules, join steps, sponsors, site settings). Edit these for content changes. |
| `assets/css/base.css` | Shared look: colours (CSS variables, same as the app), type, header and menu, footer, buttons, cards, tables, game lists. |
| `assets/css/pages/<page>.css` | Styles used by one page only. |
| `assets/js/site.js` | Loads first on every page: the menu (`NAV`), header, footer, helpers (`$`, `esc`, `paras`, `draftTag`, `fmtDate`, `content()`, `fill()`). Then calls the page's `window.pageInit(site)`. |
| `assets/js/league-data.js` | Reads `games.json` and `standings.json` from the app (`dataUrl` in `content/site.json`). Only loaded by pages that show games. |
| `assets/js/pages/<page>.js` | The page's own code: defines `window.pageInit`. |
| `assets/img/` | Crest (`crest.svg`), icons, `sponsors/` logos. |
| `tools/check.py` | Checks JSON files and links between pages. Run `python3 tools/check.py`. |
| `CNAME` | Serves GitHub Pages at new.rasasoccer.ca. |
| `robots.txt` | Keeps search engines out while it's a prototype. |

## Adding a page
1. Copy a similar page folder (e.g. `fields/`) and rename it.
2. Change `<title>`, the description, `data-page="..."`, the heading and the content area.
3. Add `assets/css/pages/<page>.css` and `assets/js/pages/<page>.js` (or remove those two lines).
4. Add it to `NAV` in `assets/js/site.js`, and to the footer if it belongs there.
5. Run `python3 tools/check.py`.

## Rules for the code
- Pages in a folder use `data-root="../"` and `../` paths; the home page uses `""`. `404.html` uses `/`.
- Every page keeps `<meta name="robots" content="noindex">` until launch (the check enforces it).
- Colours come from the variables at the top of `assets/css/base.css`. Light mode only for now.
- Check every visual change at **320px wide**, a normal phone (390px) and a computer.
- Content goes in `content/`, not hard-coded in HTML, so non-coders can edit it.
- Text from content files is always passed through `esc()` before going into HTML.
- League data quirk: in the app's `games.json`, `home` is really the away side. Use `homeTeam(g)` /
  `awayTeam(g)` from `league-data.js`. Never edit the app's data from here.

## League rules (please keep to these)
- **Privacy:** board and staff by first name and title only. Only league role emails
  (like stats@rasasoccer.ca), never personal emails or phone numbers. Never show dates of birth.
- No keys or passwords in the code. This site has no back end.
- Registration and payments stay on the current system (eSportsDesk) for now; link to it.
- Keep everything in league-owned accounts (the league's GitHub organization, rasasoccer.ca).

## Launch checklist (later)
Remove the `noindex` tags and `robots.txt` rule, remove the prototype ribbon, then point
rasasoccer.ca at this site in GoDaddy and update `CNAME`.
